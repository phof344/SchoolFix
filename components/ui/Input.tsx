import React from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  /** Rendered inside the right edge of the field, e.g. a show-password button. */
  endAdornment?: React.ReactNode;
}

export function Input({
  label,
  error,
  hint,
  endAdornment,
  className = "",
  required,
  id,
  ...props
}: InputProps) {
  const errorId = error && id ? `${id}-error` : undefined;
  const hintId = !error && hint && id ? `${id}-hint` : undefined;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={id}
          className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300"
        >
          {label}
          {required && <span className="text-red-500"> *</span>}
        </label>
      )}
      <div className="relative">
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId ?? hintId}
        className={`w-full min-h-[44px] rounded-md border px-4 py-2 text-sm shadow-sm focus-ring transition [&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_theme(colors.white)] dark:[&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_theme(colors.gray.900)] dark:bg-gray-900 dark:text-gray-100 dark:placeholder-gray-500 ${
          error ? "border-red-300 dark:border-red-500" : "border-gray-300 dark:border-gray-700"
        } ${endAdornment ? "pr-12" : ""} ${className}`}
        {...props}
      />
      {endAdornment && (
        <div className="absolute inset-y-0 right-0 flex items-center pr-1">{endAdornment}</div>
      )}
      </div>
      {error ? (
        <p id={errorId} className="mt-1 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
