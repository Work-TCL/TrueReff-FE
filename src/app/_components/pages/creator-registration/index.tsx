"use client";
import React, { useEffect, useState } from "react";
import { SlidingTabBar } from "../../components-common/tabs/sllidingTabs";
import HeaderAuth from "../auth/components/header-auth";
import {
  creatorOnBoardingSchema,
  creatorSocialConnectSchema,
  creatorStoreSetUpSchema,
  ICreatorOnBoardingSchema,
  ICreatorSocialConnectSchema,
  ICreatorStoreSetUpSchema,
} from "@/lib/utils/validations";
import { FormProvider, useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import Button from "@/app/_components/ui/button";
import BasicInfoForm from "./components/basic-details";
import SocialMedia from "./components/social-media";
import { cn, getErrorMessage, scrollToContainerByInputName } from "@/lib/utils/commonUtils";
import { useRouter, useSearchParams } from "next/navigation";
import PaymentDetails from "./components/payment-details";
import {
  IPostCreatorRegisterStepOneRequest,
} from "@/lib/types-api/auth";
import {
  creatorRegister,
  getCategories,
  getCreatorProgress,
} from "@/lib/web-api/auth";
import Loader from "../../components-common/layout/loader";
import { useCreatorStore } from "@/lib/store/creator";
import { useAuthStore } from "@/lib/store/auth-user";
import { allowedImageTypes, fileUploadLimitValidator } from "@/lib/utils/constants";
import { toastMessage } from "@/lib/utils/toast-message";
import StoreSetup, { ICategoryData } from "./components/store-setup";
import { CreditCard, FileText, Globe, Store } from "lucide-react";
import ProfileAccess from "../../components-common/dialogs/profile-approval";
import { useTranslations } from "next-intl";
import { useSession } from "next-auth/react";
import imageCompression from 'browser-image-compression';

let allTabs: {
  id: string;
  name: string;
  Icon: any;
}[] = [
    {
      id: "1",
      name: "Basic Details",
      Icon: FileText,
    },
    {
      id: "2",
      name: "Social Media",
      Icon: Globe,
    },
    {
      id: "3",
      name: "Store Setup",
      Icon: Store,
    },
    // {
    //   id: "4",
    //   name: "Payment Detail",
    //   Icon: CreditCard,
    // },
  ];

const TABS_STATUS = {
  BASIC_DETAILS: 0,
  SOCIAL_MEDIA: 1,
  STORE_SETUP: 2,
  // PAYMENT_DETAILS: 3,
};
export default function CreatorRegistrationPage() {
  const searchParams = useSearchParams();
  const translate = useTranslations();
  const { account } = useAuthStore();
  const { creator, setCreatorData } = useCreatorStore();
  const { update } = useSession();
  const router = useRouter();
  const tab = searchParams.get("tab") ?? "0";
  const [activeTab, setActiveTab] = useState(0);
  const [open, setOpen] = useState<boolean>(false);
  const [youtubeConnected, setYoutubeConnected] = useState<boolean>(false);
  const [instagramConnected, setInstagramConnected] = useState<boolean>(false);
  const [isCreatorLoading, setIsCreatorLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [creatorDetails, setCreatorDetails] = useState<any>({ completed: 0 });
  const [profileFile, setProfileFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [profilePreview, setProfilePreview] = useState<string>("");
  const [bannerPreview, setBannerPreview] = useState<string>("");
  const [channelError, setChannelError] = useState<string>("");
  const initialState = {
    state: "",
    city: "",
    gender: "",
    dob: "",
    userName: ""
  };
  const [formState, setFormState] = useState(initialState);
  const [categories, setCategories] = useState<ICategoryData[]>([]);
  const [showTrending, setShowTrending] = useState(false);
  const methods = useForm<ICreatorOnBoardingSchema>({
    defaultValues: {
      full_name: "",
      user_name: "",
      email: "",
      phone_number: "",
      state: "",
      city: "",
      gender: "",
      dob: "",
      category: [],
      sub_category: [],
      tags:[]
    },
    resolver: yupResolver(creatorOnBoardingSchema),
    mode: "all",
    reValidateMode: "onSubmit"
  });
  const storeMethods = useForm<ICreatorStoreSetUpSchema>({
    defaultValues: {
      store_name: "",
      store_description: "",
      // tags: [],
      // category: [],
      // sub_category: [],
      profile_image: "",
      banner_image: "",
    },
    resolver: yupResolver(creatorStoreSetUpSchema),
    mode: "all",
    reValidateMode: "onSubmit"
  });

  const methodsSocial = useForm<ICreatorSocialConnectSchema>({
    defaultValues: {
      channels: [
        {
          account_name: "",
          handle_name: "",
          account_link: "",
        },
        {
          account_name: "",
          handle_name: "",
          account_link: "",
        },
      ],
    },
    resolver: yupResolver(creatorSocialConnectSchema),
    mode: "onSubmit",
  });
  useEffect(() => {
    if (tab) {
      setActiveTab(parseInt(tab));
    }
  }, [tab])
  useEffect(() => {
    if (account?.email) {
      methods.setValue("email", account?.email);
      methods.setValue("full_name", account?.name);
      account?.phone && methods.setValue("phone_number", account?.phone);
    }
  }, [account?.email]);
  const onSubmit = async (data: ICreatorOnBoardingSchema) => {
    setLoading(true);
    try {
      const payload: IPostCreatorRegisterStepOneRequest = {
        full_name: data.full_name,
        email: data?.email,
        phone: data.phone_number,
        user_name: data.user_name,
        state: data?.state,
        city: data?.city,
        gender: data?.gender,
        dob: data?.dob,
        category: data.category.map((v) => v.value),
        sub_category: data.sub_category
          ? data.sub_category.map((v) => v.value)
          : [],
          tags: data.tags.length > 0 ? data.tags : [],
      };

      const response: any = await creatorRegister(
        payload, 1
      );
      if (response?.status === 200) {
        await update({
          user: {
            creator: response?.data,
          },
        });
        setCreatorData("creator", {
          creatorId: response?.data?._id,
          accountId: response?.data?.accountId,
          full_name: response?.data?.full_name,
          user_name: response?.data?.user_name,
          email: response?.data?.email,
          phone: response?.data?.phone,
          dob: response?.data?.dob,
          gender: response?.data?.gender,
          state: response?.data?.state,
          city: response?.data?.city,
          category: response?.data?.category,
          sub_category: response?.data?.sub_category,
          tags: response?.data?.tags,
          channels: response?.data?.channels,
          completed_step: response?.data?.completed_step,
          status: response?.data?.status,
          createdAt: response?.data?.createdAt,
          updatedAt: response?.data?.updatedAt,
          completed: response?.data?.completed,
          instagram_link: response?.data?.instagram_link,
          youtube_link: response?.data?.youtube_link,
          banner_image: response?.data?.banner_image,
          profile_image: response?.data?.profile_image,
          store_description: response?.data?.store_description,
          store_name: response?.data?.store_name,
        });
        router.push(`?tab=1&creatorId=${response?.data?._id}`);
      }
    } catch (error) {
      const errorMessage = getErrorMessage(error);
      toastMessage.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };
  const onStoreSetUpSubmit = async (data: ICreatorStoreSetUpSchema) => {
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("store_name", data?.store_name);
      formData.append("store_description", data?.store_description);
      formData.append("showTrending", showTrending ? "true" : "false");
      // data.category.length > 0 && data.category.forEach((ele, index) => {
      //   formData.append(`category[${index}]`, ele?.value);
      // })
      // data.sub_category && data.sub_category.length > 0 && data.sub_category.forEach((ele, index) => {
      //   formData.append(`sub_category[${index}]`, ele?.value);
      // })
      
      if (bannerFile) {
        formData.append("banner_image", bannerFile);
      }
      if (profileFile) {
        formData.append("profile_image", profileFile);
      }
      const response: any = await creatorRegister(
        formData, 3
      );
      if (response?.status === 200) {
        await update({
          user: {
            creator: response?.data,
          },
        });
        // setOpen(response?.data?.completed_step === 3 && response?.data?.status === "PENDING_APPROVAL");
        router.push("/creator/dashboard");
        setCreatorData("creator", {
          creatorId: response?.data?._id,
          accountId: response?.data?.accountId,
          full_name: response?.data?.full_name,
          user_name: response?.data?.user_name,
          email: response?.data?.email,
          phone: response?.data?.phone,
          dob: response?.data?.dob,
          gender: response?.data?.gender,
          state: response?.data?.state,
          city: response?.data?.city,
          category: response?.data?.category,
          sub_category: response?.data?.sub_category,
          tags: response?.data?.tags,
          channels: response?.data?.channels,
          completed_step: response?.data?.completed_step,
          status: response?.data?.status,
          createdAt: response?.data?.createdAt,
          updatedAt: response?.data?.updatedAt,
          completed: response?.data?.completed,
          instagram_link: response?.data?.instagram_link,
          youtube_link: response?.data?.youtube_link,
          banner_image: response?.data?.banner_image,
          profile_image: response?.data?.profile_image,
          store_description: response?.data?.store_description,
          store_name: response?.data?.store_name,
        });
        // router.push(`?tab=1&creatorId=${response?.data?._id}`);
      }
    } catch (error) {
      const errorMessage = getErrorMessage(error);
      toastMessage.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const onSubmitSocial = async () => {
    setLoading(true);
    try {
      const formData = new FormData();
      let youtubeChannelLink = methodsSocial.getValues('channels.1.account_link');
      let instagramChannelLink = methodsSocial.getValues('channels.0.account_link');
      if (youtubeChannelLink || instagramChannelLink) {
        formData.append("instagram_link", instagramChannelLink);
        formData.append("youtube_link", youtubeChannelLink);
        const response: any = await creatorRegister(formData, 2);
        if (response?.status === 200) {
          await update({
            user: {
              creator: response?.data,
            },
          });
          setCreatorData("creator", {
            creatorId: response?.data?._id,
            accountId: response?.data?.accountId,
            full_name: response?.data?.full_name,
            user_name: response?.data?.user_name,
            email: response?.data?.email,
            phone: response?.data?.phone,
            dob: response?.data?.dob,
            gender: response?.data?.gender,
            state: response?.data?.state,
            city: response?.data?.city,
            category: response?.data?.category,
            sub_category: response?.data?.sub_category,
            tags: response?.data?.tags,
            channels: response?.data?.channels,
            completed_step: response?.data?.completed_step,
            status: response?.data?.status,
            createdAt: response?.data?.createdAt,
            updatedAt: response?.data?.updatedAt,
            completed: response?.data?.completed,
            instagram_link: response?.data?.instagram_link,
            youtube_link: response?.data?.youtube_link,
            banner_image: response?.data?.banner_image,
            profile_image: response?.data?.profile_image,
            store_description: response?.data?.store_description,
            store_name: response?.data?.store_name,
          });
          router.push(`?tab=2`);
          setChannelError("");
        }
      } else {
        setChannelError("Min 1 Channel required.");
      }
    } catch (error) {
      const errorMessage = getErrorMessage(error);
      toastMessage.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const getCreator = async () => {
    setIsCreatorLoading(true);
    try {
      const creator: any = await getCreatorProgress();
      setCreatorDetails(creator);
      if (creator) {
        if (creator?.completed_step === 1) {
          router.push(
            `?tab=1`
          );
          setIsCreatorLoading(false);
        } else if (creator?.completed_step === 2) {
          router.push(
            `?tab=2`
          );
          setIsCreatorLoading(false);
        } else if (
          creator?.completed_step === 3 && creator?.status !== "APPROVED"
        ) {
          // setOpen(true);
          setIsCreatorLoading(false);
          // router.push(
          //   `?tab=2`
          // );
          router.push(`/creator/dashboard`);
        } else if (creator?.completed_step === 3 && creator?.status === "APPROVED") {
          router.push(`/creator/dashboard`);
        }
      }
      if (creator?._id) {
        methods.setValue("full_name", creator?.full_name);
        methods.setValue("user_name", creator?.user_name);
        methods.setValue("email", creator?.email);
        methods.setValue("phone_number", creator?.phone);
        methods.setValue("state", creator?.state);
        methods.setValue("city", creator?.city);
        methods.setValue("gender", creator?.gender);
        methods.setValue("dob", new Date(creator?.dob).toLocaleDateString());
        setFormState({
          state: creator?.state,
          city: creator?.city,
          gender: creator?.gender,
          dob: new Date(creator?.dob).toISOString().split("T")[0],
          userName: creator?.user_name
        })
        storeMethods.setValue("store_name", creator?.store_name);
        storeMethods.setValue("store_description", creator?.store_description);
        methods.setValue("tags", creator?.tags);
        storeMethods.setValue("profile_image", creator?.profile_image);
        storeMethods.setValue("banner_image", creator?.banner_image);
        setBannerPreview(creator?.banner_image);
        setProfilePreview(creator?.profile_image);
        setCreatorData("creator", {
          creatorId: creator?._id,
          accountId: creator?.accountId,
          full_name: creator?.full_name,
          user_name: creator?.user_name,
          email: creator?.email,
          phone: creator?.phone,
          dob: creator?.dob,
          gender: creator?.gender,
          state: creator?.state,
          city: creator?.city,
          category: creator?.category,
          sub_category: creator?.sub_category,
          tags: creator?.tags,
          channels: creator?.channels,
          completed_step: creator?.completed_step,
          status: creator?.status,
          createdAt: creator?.createdAt,
          updatedAt: creator?.updatedAt,
          completed: creator?.completed,
          instagram_link: creator?.instagram_link,
          youtube_link: creator?.youtube_link,
          banner_image: creator?.banner_image,
          profile_image: creator?.profile_image,
          store_description: creator?.store_description,
          store_name: creator?.store_name,
        });
      }
    } catch (e) {
    } finally {
      setIsCreatorLoading(false);
    }
  };
  const fetchCategory = async () => {
    try {
      const response = await getCategories({ page: 0, limit: 0, type: "creator" });
      let data = response?.data?.data;
      setCategories(data);
    } catch (error: any) {
      console.log("Error Fetching channels", error.message);
    }
  };
  useEffect(() => {
    (async () => {
      await getCreator();
      await fetchCategory();
    })();
  }, []);

  useEffect(() => {
    if (Object.keys(methods.formState.errors)?.length > 0) {
      const error = Object.keys(methods.formState.errors)[0];
      if (error) {
        scrollToContainerByInputName(error);
      }
    }
  }, [Object.keys(methods.formState.errors)?.length]);

  useEffect(() => {
    if (creator?.category?.length > 0) {
      let parentCategory = categories
        ?.filter((ele: ICategoryData) => creator?.category?.includes(ele?._id))
        ?.map((ele: ICategoryData) => ({ value: ele?._id, label: ele?.name }));
      methods.setValue("category", parentCategory);
    }
    if (creator?.sub_category?.length > 0) {
      let subCategory = categories
        ?.filter((ele: ICategoryData) =>
          creator?.sub_category?.includes(ele?._id)
        )
        ?.map((ele: ICategoryData) => ({ value: ele?._id, label: ele?.name }));
      methods.setValue("sub_category", subCategory);
    }
  }, [categories, creator?.category, creator?.sub_category, tab]);

  const handleImageSelect = async (
    e: React.ChangeEvent<HTMLInputElement> | any,
    type: "profile" | "banner"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!allowedImageTypes.includes(file.type)) {
      storeMethods.setError(type === "banner" ? "banner_image" : "profile_image", {
        type: "manual",
        message: "Only JPG and PNG images are allowed.",
      });
      return;
    }

    const isValid = await fileUploadLimitValidator(file.size);
    if (!isValid) return;

    const previewURL = URL.createObjectURL(file);
    const compressedFile = await imageCompression(file, {
      maxSizeMB: 1, // Compress to 1MB or less
      maxWidthOrHeight: 1024,
      useWebWorker: true,
    });


    if (type === "profile") {
      setProfileFile(compressedFile);
      setProfilePreview(previewURL);
      storeMethods.setValue("profile_image", previewURL);
      storeMethods.setError("profile_image", {
        type: "manual",
        message: "",
      });
    } else {
      setBannerFile(compressedFile);
      setBannerPreview(previewURL);
      storeMethods.setValue("banner_image", previewURL);
      storeMethods.setError("banner_image", {
        type: "manual",
        message: "",
      });
    }
  };

  const handleOnSelect = (value: any, name: any) => {
    setFormState({ ...formState, [name]: value });
    methods.setValue(name, value);
    if (name === "state") {
      setFormState({ ...formState, [name]: value, city: "" });
      methods.setValue("city", "");
    }
    if (value) {
      methods.setError(name, {
        type: "manual",
        message: "",
      });
    }
  };

  const handleTabChange = (index: number) => {
    if (index > activeTab) {
      if (index === TABS_STATUS.BASIC_DETAILS) {
          router.push(`?tab=${index}`);
      } else if (index === TABS_STATUS.SOCIAL_MEDIA && creatorDetails?.completed_step >= 1) {
          router.push(`?tab=${index}`);
      } else if (index === TABS_STATUS.STORE_SETUP && creatorDetails?.completed_step >= 2) {
          router.push(`?tab=${index}`);
      } else {
        toastMessage.info(`Please complete the ${allTabs[index - 1]?.name} first.`);
      }
    } else {
      router.push(`?tab=${index}`);
    }
  };

  return (
    <div className="max-w-[960px] w-full mx-auto lg:px-0 md:px-4 px-2 md:pt-5 pt-5 pb-2  overflow-hidden flex flex-col gap-8">
      {isCreatorLoading && <Loader />}
      {!isCreatorLoading && (
        <>
          <HeaderAuth />
          <div className="w-full md:py-6 md:px-6 drop-shadow-sm bg-white rounded-lg h-full overflow-hidden flex-1 flex flex-col">
            {/* <div className="flex justify-center md:text-[38px] text-2xl md:py-0 py-5 px-4 font-semibold">
              {
                {
                  [TABS_STATUS.BASIC_DETAILS]: "Creator Registration",
                  [TABS_STATUS.STORE_SETUP]: "Setup your Store",
                  [TABS_STATUS.SOCIAL_MEDIA]: "Connect Your Social Accounts",
                  // [TABS_STATUS.PAYMENT_DETAILS]: "Set Up Your Payment Info",
                }[activeTab]
              }
            </div> */}
            <SlidingTabBar
              tabs={allTabs}
              setActiveTabIndex={handleTabChange}
              activeTabIndex={activeTab}
              grid={3}
            />
            {
              {
                [TABS_STATUS.BASIC_DETAILS]: <FormProvider {...methods}>
                  <form
                    onSubmit={methods.handleSubmit(onSubmit)}
                    className="md:pt-6 mt-3 w-full h-full overflow-auto md:px-5 px-3 flex-1 flex flex-col justify-between gap-3"
                  >
                    <BasicInfoForm
                      handleOnSelect={handleOnSelect}
                      methods={methods}
                      formState={formState}
                        categories={categories}
                    />
                    <div className="flex bg-white">
                      <Button
                        type="submit"
                        className={cn(
                          "w-fit font-medium px-8")}
                        size="small"
                        loading={loading}
                        disabled={loading}
                      >
                        {translate("Save_and_Continue")}
                      </Button>
                    </div>
                  </form>
                </FormProvider>,
                [TABS_STATUS.SOCIAL_MEDIA]: <FormProvider {...methodsSocial}>
                  <form
                    className="md:pt-6 mt-3 w-full h-full overflow-auto md:px-5 px-3 flex-1 flex flex-col justify-between gap-3 relative"
                  >
                    <SocialMedia
                      setYoutubeConnected={setYoutubeConnected}
                      youtubeConnected={youtubeConnected}
                      setInstagramConnected={setInstagramConnected}
                      instagramConnected={instagramConnected}
                      methods={methodsSocial}
                      creator={creatorDetails}
                    />
                    <div className="flex items-center gap-4 bg-white">
                      <Button
                        className={cn(
                          "w-fit font-medium px-8"
                        )}
                        size="small"
                        onClick={onSubmitSocial}
                        loading={loading}
                        disabled={loading || !(instagramConnected || youtubeConnected)}
                      >
                        {translate("Save_and_Continue")}
                      </Button>
                      {channelError && <span className="text-red-600 text-sm">{channelError}</span>}
                    </div>
                  </form>
                </FormProvider>,
                [TABS_STATUS.STORE_SETUP]: <FormProvider {...storeMethods}>
                  <form
                    onSubmit={storeMethods.handleSubmit(onStoreSetUpSubmit)}
                    className="md:pt-6 mt-3 w-full h-full overflow-auto md:px-5 px-3 flex-1 flex flex-col justify-between gap-3 relative"
                  >
                    <StoreSetup
                      handleImageSelect={handleImageSelect}
                      profilePreview={profilePreview}
                      bannerPreview={bannerPreview}
                      methods={storeMethods}
                      categories={categories}
                      showTrending={showTrending} 
                      setShowTrending={setShowTrending}
                      isRegistration={true}
                    />
                    <div className="flex bg-white">
                      <Button
                        type="submit"
                        className={cn("w-fit font-medium px-8", "block")}
                        size="small"
                        loading={loading}
                        disabled={loading}
                      >
                        {translate("Save_and_Continue")}
                      </Button>
                    </div>
                  </form>
                </FormProvider>,
                // [TABS_STATUS.PAYMENT_DETAILS]: <FormProvider {...methodsSocial}>
                //   <form
                //     onSubmit={methodsSocial.handleSubmit(onSubmitSocial)}
                //     className="md:pt-6 mt-3 w-full h-full overflow-auto md:px-5 px-3 flex-1 flex flex-col justify-between gap-3 relative"
                //   >
                //     <PaymentDetails />
                //     <div className="flex bg-white">
                //       <Button
                //         type="button"
                //         className="w-fit bg-white text-black font-medium px-8"
                //         size="small"
                //         onClick={() => {
                //           activeTab < 2 && router.push(`?tab=${activeTab + 1}`);
                //           if (activeTab === TABS_STATUS.SOCIAL_MEDIA) {
                //             router.push("/creator/dashboard");
                //           }
                //         }}
                //       >
                //         {"Skip"}
                //       </Button>

                //       <Button
                //         className={cn("w-fit font-medium px-8", "block")}
                //         size="small"
                //         onClick={handleTriggerStepper}
                //         loading={loading}
                //         disabled={loading}
                //       >
                //         {translate("Save_and_Continue")}
                //       </Button>
                //     </div>
                //   </form>
                // </FormProvider>,
              }[activeTab]
            }
          </div>
        </>
      )}
      {/* {open && <ProfileAccess />} */}
    </div>
  );
}
