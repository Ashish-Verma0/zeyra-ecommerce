import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";

type ConfirmDialogProps = {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: React.ReactNode;
    description?: string;
  confirmText?: string;
  cancelText?: string;
  imagePath?:string;
};

const ConfirmDialog = ({
  open,
  onClose,
  onConfirm,
  title,
  description ,
  confirmText ,
  cancelText,
  imagePath

}: ConfirmDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <div className="flex justify-center flex-col items-center gap-4">
             <img className="mr-4" src={imagePath} />
          
         <p className="text-[20px] font-bold text-center">
            {title}
          </p>

         <span className="text-center text-[14px]">
            {description}
          </span>

          <div className="flex gap-3 mt-4">
            <button
              onClick={onClose}
             className="px-4 py-2  text-[14px] w-[185px] h-[40px] font-bold border border-[#111111] rounded"
            >
              {cancelText}
            </button>

            <button
              onClick={() => {
                onConfirm();
                onClose();
              }}
             className="px-4 py-2 text-[14px] w-[185px] h-[40px] font-bold  bg-[#111111] text-white rounded"
            >
              {confirmText}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ConfirmDialog;