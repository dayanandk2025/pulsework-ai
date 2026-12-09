import axios from "axios";
import { Link, useNavigate } from "react-router";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

const schema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

const API_URL = "http://localhost:3000/api/auth/register";

const Register = () => {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (formData) => {
    try {
      await axios.post(API_URL, formData);
      navigate("/login");
    } catch (requestError) {
      setError("root", {
        type: "server",
        message:
          requestError.response?.data?.message ??
          "Unable to create the account.",
      });
    }
  };

  return (
    <main className="grid min-h-dvh place-items-center bg-white px-4 py-6 text-[#242424]">
      <section
        className="w-full max-w-[424px] rounded-[14px] border-2 border-[#929db0] bg-white px-8 pt-9 pb-[18px]"
        aria-labelledby="register-title"
      >
        <h1
          id="register-title"
          className="mb-8 text-center text-[23px] font-bold text-[#203b5e]"
        >
          Pulseworks
        </h1>

        <form className="flex flex-col gap-5" onSubmit={handleSubmit(onSubmit)} noValidate>
          <label className="flex flex-col gap-1 text-sm">
            Name
            <input
              placeholder="Your name"
              autoComplete="name"
              {...register("name")}
              className="h-11 rounded-md border-2 border-[#929db0] px-3"
            />
            {errors.name && (
              <span role="alert" className="text-[13px] text-[#b42318]">
                {errors.name.message}
              </span>
            )}
          </label>

          <label className="flex flex-col gap-1 text-sm">
            Email
            <input
              type="email"
              placeholder="name@college.edu"
              autoComplete="email"
              {...register("email")}
              className="h-11 rounded-md border-2 border-[#929db0] px-3"
            />
            {errors.email && (
              <span role="alert" className="text-[13px] text-[#b42318]">
                {errors.email.message}
              </span>
            )}
          </label>

          <label className="flex flex-col gap-1 text-sm">
            Password
            <input
              type="password"
              placeholder="**********"
              autoComplete="new-password"
              {...register("password")}
              className="h-11 rounded-md border-2 border-[#929db0] px-3"
            />
            {errors.password && (
              <span role="alert" className="text-[13px] text-[#b42318]">
                {errors.password.message}
              </span>
            )}
          </label>

          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-[52px] rounded-lg bg-[#203b5e] font-bold text-white hover:bg-[#182f4d]"
          >
            Create workspace
          </button>

          {errors.root && (
            <p role="alert" className="text-[13px] text-[#b42318]">
              {errors.root.message}
            </p>
          )}
        </form>

        <p className="mt-7 text-center text-sm text-[#315477]">
          Already have a workspace? <Link to="/login" className="hover:underline">Log in</Link>
        </p>
      </section>
    </main>
  );
};

export default Register;
