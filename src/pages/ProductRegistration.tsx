import { FormEvent, useState } from "react";
import ProductRegistrationLayout from "@/components/product-registration/ProductRegistrationLayout";
import StartRegistrationStep from "@/components/product-registration/StartRegistrationStep";
import ProductDetailsStep from "@/components/product-registration/ProductDetailsStep";
import CoverageSummaryStep from "@/components/product-registration/CoverageSummaryStep";
import SuccessStep from "@/components/registration/SuccessStep";
import { ProductRegistrationStep } from "@/components/product-registration/types";

const ProductRegistration = () => {
  const [step, setStep] = useState<ProductRegistrationStep>(1);
  const [productType, setProductType] = useState("Smart Locks");
  const [orderId, setOrderId] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [deviceName, setDeviceName] = useState("");

  const onStartSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!serialNumber.trim()) {
      return;
    }
    setStep(2);
  };

  const onProductDetailsSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStep(3);
  };

  return (
    <ProductRegistrationLayout step={step}>
      {step === 1 && (
        <StartRegistrationStep
          productType={productType}
          orderId={orderId}
          serialNumber={serialNumber}
          deviceName={deviceName}
          setProductType={setProductType}
          setOrderId={setOrderId}
          setSerialNumber={setSerialNumber}
          setDeviceName={setDeviceName}
          onSubmit={onStartSubmit}
        />
      )}
      {step === 2 && (
        <ProductDetailsStep
          productType={productType}
          setProductType={setProductType}
          onBack={() => setStep(1)}
          onSubmit={onProductDetailsSubmit}
        />
      )}
      {step === 3 && <CoverageSummaryStep onBack={() => setStep(2)} onConfirm={() => setStep(4)} />}
      {step === 4 && (
        <SuccessStep
          title="Registration Complete"
          description="Your registration is complete. You can now log in to your account."
          titleMaxWidthClassName="max-w-[320px]"
        />
      )}
    </ProductRegistrationLayout>
  );
};

export default ProductRegistration;

