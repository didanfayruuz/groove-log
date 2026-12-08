interface FieldErrorProps {
  message?: string | null;
  className?: string;
}

export default function FieldError({ message, className = "" }: FieldErrorProps) {
  if (!message) return null;
  return (
    <p role="alert" className={`text-xs font-medium text-red-600 ${className}`}>
      {message}
    </p>
  );
}