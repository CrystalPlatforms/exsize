import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Info } from "lucide-react";

const ROLE_INFO_TEXT =
  "Parents manage the family, chores and rewards. Children complete chores and earn ExBucks.";

interface RoleChoiceDialogProps {
  open: boolean;
  isSaving: boolean;
  onChoose: (role: "parent" | "child") => void;
}

/** Shown once after the first Google login: a brand-new account must pick
 * parent or child. Controlled `open` without onOpenChange keeps the dialog
 * up until a choice is made — overlay clicks and Esc change nothing. */
export function RoleChoiceDialog({ open, isSaving, onChoose }: RoleChoiceDialogProps) {
  return (
    <Dialog open={open}>
      <DialogContent className="sm:max-w-md" showCloseButton={false}>
        <button
          type="button"
          aria-label="More info"
          className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
          onClick={() => alert(ROLE_INFO_TEXT)}
        >
          <Info className="h-5 w-5" />
        </button>
        <DialogHeader>
          <DialogTitle className="text-center text-2xl font-bold">Who are you?</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <Button
            variant="outline"
            disabled={isSaving}
            onClick={() => onChoose("child")}
            className="h-28 flex-col gap-2"
          >
            <span className="text-4xl" aria-hidden="true">
              🧒
            </span>
            Child
          </Button>
          <Button
            disabled={isSaving}
            onClick={() => onChoose("parent")}
            className="h-28 flex-col gap-2"
          >
            <span className="text-4xl" aria-hidden="true">
              👨‍👩‍👧
            </span>
            Parent
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
