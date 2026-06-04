type AccountPlaceholderPanelProps = {
  title: string;
};

const AccountPlaceholderPanel = ({ title }: AccountPlaceholderPanelProps) => (
  <div className="flex w-full min-h-[320px] flex-col items-start justify-start text-left">
    <p className="font-['Helvetica',Arial,sans-serif] text-[18px] font-bold text-[#111111]">{title}</p>
    <p className="mt-2 max-w-xl font-['Helvetica',Arial,sans-serif] text-[14px] font-normal leading-relaxed text-[#707076]">
      This section will be available soon. Same typography and spacing as the rest of your account area.
    </p>
  </div>
);

export default AccountPlaceholderPanel;
