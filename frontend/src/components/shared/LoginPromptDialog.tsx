import { useLocation, useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface LoginPromptDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
}

export default function LoginPromptDialog({
  open,
  onOpenChange,
  title,
}: LoginPromptDialogProps) {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-xl border border-gray-300 bg-white p-6 shadow-sm">
        <DialogHeader className="space-y-2 text-left">
          <DialogTitle className="text-xl font-bold text-navy-900">
            {title}
          </DialogTitle>
          <DialogDescription className="text-sm text-slate-600">
            Reviews, ratings, collection, and wishlist are for members. You can
            keep browsing the catalog without an account.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => navigate("/login", { state: { from: location } })}
            className="w-full rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark"
          >
            Log in
          </button>
          <button
            type="button"
            onClick={() => navigate("/register", { state: { from: location } })}
            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-navy-900 transition hover:bg-page"
          >
            Create account
          </button>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="mt-1 w-full py-1.5 text-center text-sm font-medium text-brand hover:text-brand-dark"
          >
            Continue browsing
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}