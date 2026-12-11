import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const userSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, "Enter a username.")
    .refine(
      (value) => !/^\d+$/.test(value),
      "Username cannot contain only numbers."
    ),
  email: z.string().trim().email("Enter a valid email address."),
  phonenumber: z
    .string()
    .trim()
    .regex(/^[0-9]{10}$/, "Enter a phone number with exactly 10 digits."),
});

const UserForm = ({ user, onSubmit, onCancel }) => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(userSchema),
    defaultValues: {
      username: user?.username ?? "",
      email: user?.email ?? "",
      phonenumber: user?.phonenumber ?? "",
    },
  });

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="mb-8 rounded-xl border border-emerald-700 border-t-4 border-t-emerald-500 bg-white p-5 shadow-sm"
    >
      <h2 className="mb-4 text-lg font-semibold text-[#14532d]">
        {user ? "Edit member" : "Add a member"}
      </h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-[#166534]">
          Member name
          <input
            {...register("username")}
            aria-invalid={Boolean(errors.username)}
            className="mt-1 w-full rounded-lg border border-[#86b89a] px-3 py-2 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
          {errors.username && (
            <span role="alert" className="mt-1 block text-sm text-red-700">
              {errors.username.message}
            </span>
          )}
        </label>

        <label className="block text-sm font-medium text-[#166534]">
          Email
          <input
            type="email"
            {...register("email")}
            aria-invalid={Boolean(errors.email)}
            className="mt-1 w-full rounded-lg border border-[#86b89a] px-3 py-2 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
          {errors.email && (
            <span role="alert" className="mt-1 block text-sm text-red-700">
              {errors.email.message}
            </span>
          )}
        </label>

        <label className="block text-sm font-medium text-[#166534] sm:col-span-2">
          Phone number
          <input
            type="tel"
            {...register("phonenumber")}
            aria-invalid={Boolean(errors.phonenumber)}
            className="mt-1 w-full rounded-lg border border-[#86b89a] px-3 py-2 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
          {errors.phonenumber && (
            <span role="alert" className="mt-1 block text-sm text-red-700">
              {errors.phonenumber.message}
            </span>
          )}
        </label>
      </div>

      <div className="mt-4 flex gap-2">
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-[#14532d] px-4 py-2 text-sm font-medium text-white hover:bg-[#0f3f22] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Saving..." : user ? "Save changes" : "Add member"}
        </button>

        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-[#86b89a] px-4 py-2 text-sm font-medium text-[#166534] hover:bg-[#f0fdf4]"
        >
          Cancel
        </button>
      </div>
    </form>
  );
};

export default UserForm;
