import SuccessStep from "@/components/registration/SuccessStep";

const ForgotPasswordSuccessStep = () => {
  return (
    <SuccessStep
      title="Check your email"
      description="If an account exists for that address, we sent a link to reset your password. Open the link, then sign in with your new password."
      titleMaxWidthClassName="max-w-[320px]"
      loginButtonTo="/"
    />
  );
};

export default ForgotPasswordSuccessStep;
