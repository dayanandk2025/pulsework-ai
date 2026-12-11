import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const taskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be 3-120 characters.")
    .max(120, "Title must be 3-120 characters."),
  description: z.string(),
  status: z.enum(["Open", "Active", "Completed"]),
  owner: z.string().trim().min(1, "Enter an assignee."),
});

const TaskForm = ({ task, onSubmit, onCancel }) => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: task?.title ?? "",
      description: task?.description ?? "",
      status: task?.status ?? "Open",
      owner: task?.owner ?? "",
    },
  });

  const inputClass =
    "min-h-12 w-full rounded-md border-2 border-[#15803d] bg-white px-[13px] py-[11px] text-black placeholder:text-[#6b8f71] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d] aria-invalid:border-[#b42318]";

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="mx-auto mb-8 w-full max-w-[880px] rounded-2xl border-2 border-[#86b89a] bg-white px-12 pt-10 pb-8 max-sm:px-5 max-sm:pt-7 max-sm:pb-[22px]"
      noValidate
    >
      <h2 className="mb-[30px] text-2xl font-bold text-[#14532d]">
        {task ? "Edit Action Item" : "New Action Item"}
      </h2>

      <div className="grid grid-cols-2 gap-5 max-sm:grid-cols-1">
        <label className="col-span-full flex min-w-0 flex-col gap-1.5 text-sm text-[#303030]">
          Title
          <input
            {...register("title")}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? "task-title-error" : undefined}
            placeholder="Enter item title"
            className={inputClass}
          />
          {errors.title && (
            <span id="task-title-error" role="alert" className="text-[13px] text-[#b42318]">
              {errors.title.message}
            </span>
          )}
        </label>

        <label className="col-span-full flex min-w-0 flex-col gap-1.5 text-sm text-[#303030]">
          Description
          <textarea
            {...register("description")}
            rows={3}
            placeholder="Add a description"
            className={inputClass}
          />
        </label>

        <label className="flex min-w-0 flex-col gap-1.5 text-sm text-[#303030]">
          Status
          <select {...register("status")} className={inputClass}>
            <option>Open</option>
            <option>Active</option>
            <option>Completed</option>
          </select>
        </label>

        <label className="flex min-w-0 flex-col gap-1.5 text-sm text-[#303030]">
          Assignee
          <input
            {...register("owner")}
            aria-invalid={Boolean(errors.owner)}
            aria-describedby={errors.owner ? "task-owner-error" : undefined}
            placeholder="Enter assignee name"
            className={inputClass}
          />
          {errors.owner && (
            <span id="task-owner-error" role="alert" className="text-[13px] text-[#b42318]">
              {errors.owner.message}
            </span>
          )}
        </label>
      </div>

      <div className="mt-8 flex items-center justify-between gap-4 max-sm:flex-col-reverse max-sm:items-stretch">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[54px] rounded-[9px] px-8 text-[15px] font-bold text-[#14532d] hover:bg-[#dcfce7]"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="min-h-[54px] rounded-[9px] bg-[#14532d] px-8 text-[15px] font-bold text-white hover:bg-[#0f3f22] disabled:opacity-65"
        >
          {isSubmitting ? "Saving..." : task ? "Save changes" : "Save item"}
        </button>
      </div>
    </form>
  );
};

export default TaskForm;
