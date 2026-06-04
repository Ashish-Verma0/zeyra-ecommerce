import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import AccountSidebar from "@/components/account/AccountSidebar";
import MyAccountLayout from "@/components/account/MyAccountLayout";
import { accountTabTitle, parseAccountTabId, type AccountTabId } from "@/components/account/types";
import MyOrdersPanel from "@/components/account/panels/MyOrdersPanel";
import AccountPlaceholderPanel from "@/components/account/panels/AccountPlaceholderPanel";
import MyWishlist from "@/components/account/panels/MyWishlist";
import MyAddresses from "@/components/account/panels/MyAddresses";
import DeleteAccount from "@/components/account/panels/DeleteAccount";
import MyReviews from "@/components/account/panels/MyReviews";
import PaymentOptions from "@/components/account/panels/PaymentOptions";
import AccountSettings from "@/components/account/panels/AccountSettings";

const AccountDashboard = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabFromUrl = parseAccountTabId(searchParams.get("tab"));
  const [activeTab, setActiveTab] = useState<AccountTabId>(tabFromUrl);

  useEffect(() => {
    setActiveTab(tabFromUrl);
  }, [tabFromUrl]);

  const handleTabChange = (id: AccountTabId) => {
    setActiveTab(id);
    setSearchParams(id === "orders" ? {} : { tab: id }, { replace: true });
  };

  const main =
    activeTab === "orders" ? (
      <MyOrdersPanel />
    ) : activeTab === "wishlist" ? (
      <MyWishlist />
    ) : activeTab === "addresses" ? (
      <MyAddresses />
    ) : activeTab === "delete" ? (
      <DeleteAccount />
    ) : activeTab === "reviews" ? (
      <MyReviews />
    ) : activeTab === "payments" ? (
      <PaymentOptions />
    ) : activeTab === "settings" ? (
      <AccountSettings />
    ) : (
      <AccountPlaceholderPanel title={accountTabTitle[activeTab]} />
    );

  return (
    <MyAccountLayout
      title={accountTabTitle[activeTab]}
      sidebar={<AccountSidebar active={activeTab} onChange={handleTabChange} />}
    >
      {main}
    </MyAccountLayout>
  );
};

export default AccountDashboard;
