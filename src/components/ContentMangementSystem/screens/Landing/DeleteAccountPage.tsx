import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, Trash2 } from "lucide-react";
import { deleteAccountApi } from "../../../../actions/auth";
import { toast } from "../../../../custom-hooks/use-toast";

const DeleteAccountPage: React.FC = () => {
  const [email, setEmail] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deletedSuccess, setDeletedSuccess] = useState(false);

  const handleRequestDelete = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid account email address.",
        variant: "error",
      });
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteAccountApi(email.trim());
      setDeletedSuccess(true);
      setConfirmOpen(false);
      setEmail("");
      toast({
        title: "Account Deleted",
        description: "Your account has been deactivated successfully.",
        variant: "success",
      });
    } catch (error: any) {
      const msg =
        error?.response?.data?.message ||
        "Account not found or could not be deleted.";
      toast({
        title: "Unable to Delete Account",
        description: msg,
        variant: "error",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <section className="w-full bg-slate-50 py-14 px-4 sm:px-6 lg:px-8 min-h-[70vh] flex items-center justify-center">
      <div className="w-full max-w-lg bg-white rounded-3xl border border-slate-100 shadow-sm p-6 sm:p-10 space-y-6">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center shrink-0">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Delete Account
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Permanently deactivate your RentMatch account
            </p>
          </div>
        </div>

        {deletedSuccess ? (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-emerald-900">
                Account Deactivated
              </h2>
              <p className="text-xs sm:text-sm text-emerald-800 leading-relaxed">
                Your account has been deactivated and can no longer be used to
                sign in.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleRequestDelete} className="space-y-4">
            <div className="rounded-2xl bg-amber-50 border border-amber-200/80 p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-xs sm:text-sm text-amber-900 leading-relaxed">
                Enter the email address associated with your RentMatch account.
                Once deleted, your account will be deactivated and you will no
                longer be able to log in.
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="delete-account-email"
                className="block text-sm font-semibold text-slate-700"
              >
                Account Email *
              </label>
              <input
                id="delete-account-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your registered email address"
                className="w-full px-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              />
            </div>

            <button
              type="submit"
              disabled={isDeleting}
              className="w-full py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Delete Account
            </button>
          </form>
        )}

        {confirmOpen && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl space-y-4">
              <h3 className="text-lg font-bold text-slate-900">
                Confirm Account Deletion
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Are you sure you want to delete the account for{" "}
                <span className="font-semibold text-slate-900">{email}</span>?
                This action will deactivate the account immediately.
              </p>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setConfirmOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                  className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl disabled:opacity-50 cursor-pointer"
                >
                  {isDeleting ? "Deleting..." : "Yes, Delete"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default DeleteAccountPage;
