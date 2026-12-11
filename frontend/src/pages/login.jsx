
import api from "../api";
import { Link, useNavigate } from "react-router";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import socket, { setSocketToken } from "../socket";

const schema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .email("Enter a valid email address."),

  password: z
    .string()
    .min(1, "Password is required."),
});

const API_URL = "/api/auth/login";

const Login = () => {
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (formData) => {
    try {
      const { data } = await api.post(API_URL, formData);

      // Check whether backend returned the required data
      if (!data.token || !data.user) {
        throw new Error("Invalid login response from server.");
      }

      // Store JWT authentication token
      localStorage.setItem("tasknestToken", data.token);

      // Store logged-in user information
      localStorage.setItem(
        "tasknestUser",
        JSON.stringify(data.user)
      );
      setSocketToken(data.token);
      socket.connect();

      // Navigate after successful login
      navigate("/", { replace: true });
    } catch (requestError) {
      setError("root", {
        type: "server",
        message:
          requestError.response?.data?.message ??
          requestError.message ??
          "Unable to log in. Please try again.",
      });
    }
  };

  return (
    <main className="grid min-h-dvh place-items-center bg-[#f4fbf6] px-4 py-6 text-[#242424]">
      <section
        className="w-full max-w-[424px] rounded-[14px] border-2 border-[#86b89a] bg-white px-8 pt-9 pb-[18px]"
        aria-labelledby="login-title"
      >
        <h1
          id="login-title"
          className="mb-8 text-center text-[23px] font-bold text-[#14532d]"
        >
          TaskNest
        </h1>

        <form
          className="flex flex-col gap-5"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          {/* Email */}
          <label className="flex flex-col gap-1 text-sm">
            Email

            <input
              type="email"
              placeholder="alex@tasknest.io"
              autoComplete="email"
              {...register("email")}
              className="h-11 rounded-md border-2 border-[#86b89a] px-3 focus:outline-none focus:ring-2 focus:ring-[#15803d] aria-invalid:border-[#b42318]"
              aria-invalid={Boolean(errors.email)}
            />

            {errors.email && (
              <span role="alert" className="text-[13px] text-[#b42318]">
                {errors.email.message}
              </span>
            )}
          </label>

          {/* Password */}
          <label className="flex flex-col gap-1 text-sm">
            Password

            <input
              type="password"
              placeholder="**********"
              autoComplete="current-password"
              {...register("password")}
              className="h-11 rounded-md border-2 border-[#86b89a] px-3 focus:outline-none focus:ring-2 focus:ring-[#15803d] aria-invalid:border-[#b42318]"
              aria-invalid={Boolean(errors.password)}
            />

            {errors.password && (
              <span role="alert" className="text-[13px] text-[#b42318]">
                {errors.password.message}
              </span>
            )}
          </label>

          {/* Login Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-[52px] rounded-lg bg-[#14532d] font-bold text-white hover:bg-[#0f3f22] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Logging in..." : "Log in"}
          </button>

          {/* Server Error */}
          {errors.root && (
            <p role="alert" className="text-[13px] text-[#b42318]">
              {errors.root.message}
            </p>
          )}
        </form>

        <p className="mt-7 text-center text-sm text-[#166534]">
          New here?{" "}
          <Link
            to="/register"
            className="hover:underline"
          >
            Create an account
          </Link>
        </p>
      </section>
    </main>
  );
};

export default Login;
