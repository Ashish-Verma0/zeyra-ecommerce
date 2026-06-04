import React from "react";

const DeleteAccount: React.FC = () => {
  const handleCancel = () => {
    console.log("Account deletion cancelled");
  };

  const handleDelete = () => {
    console.log("Account deleted");
  };

  return (
    <div className=" mx-auto p-6 bg-white border border-gray-300 rounded-[16px] shadow-md">
      <h2 className="text-[24px] font-bold  text-[#111111] mb-4">
        We’re sorry to see you go.
      </h2>

      <p className="text-[14px] text-[#414141] mb-4">
        Before you delete your account, please take a moment to review what this
        means for you.
      </p>
      <h4 className="text-[18px] font-bold pb-2">
        What happens after you delete your account?
      </h4>
      <span className="text-sm">If I continue with deletion:</span>
      <ul className="list-disc list-inside text-sm text-gray-700 ">
        <li>I will lose access to my order history.</li>
        <li>I won’t be able to track current or past orders.</li>
        <li>My saved addresses and payment methods will be removed.</li>
        <li>My wallet balance and reward points will be permanently lost.</li>
        <li>Any active subscriptions will be canceled.</li>
        <li>My personal information will be permanently deleted.</li>
      </ul>
      <span className="text-sm">This action cannot be undone.</span>

      <div className="space-y-2 mb-6">
        <h4 className="text-[18px] font-bold pt-2 pb-2">Before you go...</h4>

        <ul className="list-disc list-inside text-sm text-gray-700 mb-4">
          <li>
            Download a copy of your complete order history before deletion.
          </li>
          <li>
            Note that the account deletion is final. There will be no way to
            restore your account after that.
          </li>
        </ul>
      </div>

    <div className="flex flex-col sm:flex-row justify-between gap-4">
  <button
    onClick={handleDelete}
    className="w-full sm:w-[48%] bg-[#EBE8EE] text-gray-700 py-2 rounded-[8px] text-center text-[14px] font-bold transition"
  >
    Delete Account
  </button>

  <button
    onClick={handleCancel}
    className="w-full sm:w-[48%] bg-[#3B1550] text-[14px] font-bold text-white py-2 rounded-[8px] text-center transition"
  >
    Never mind, keep my account & deactivate it
  </button>
</div>
    </div>
  );
};

export default DeleteAccount;
