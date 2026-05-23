"use client";

import { LoaderCircle } from "lucide-react";
import { getErrorMessage } from "@/lib/utils/commonUtils";
import toast from "react-hot-toast";
import { useCallback, useEffect, useRef, useState } from "react";
import Loading from "../loading";
import Loader from "@/app/_components/components-common/layout/loader";
import { EmptyPlaceHolder } from "@/app/_components/ui/empty-place-holder";
import { useTranslations } from "next-intl";
import axios from "@/lib/web-api/axios";
import { debounce } from "lodash";
import { SearchInput } from "@/app/_components/components-common/search-field";
import ProductCard from "./_components/product-card";
import CategorySingleSelect from "@/app/_components/components-common/category-only-dropdown";
import CategorySliderFilter from "@/app/_components/components-common/categoryFilter";
import { useRouter } from "next/navigation";
export interface ICollaboration {
  _id: string;
  productId: string;
  collaborationStatus: string;
}
export interface IBrandProduct {
  _id: string;
  title: string;
  channelProductId: string;
  vendorId: string;
  sku: string;
  description: string;
  media: string[];
  price: number;
  channelName: string;
  category: ICategory[];
  subCategory: string[];
  tags: string[];
  lifeTime: boolean;
  startDate: string;
  endDate: string;
  status: string;
  commission: number;
  commission_type: string;
  referenceLinks: string[];
  creatorMaterial: string[];
  videoType: string;
  channels: string[];
  notes: string;
  discount: number;
  discountType: string;
  couponCode: string;
  createdAt: string;
  updatedAt: string;
  collaboration: ICollaboration;
  categories?: string[];
  tag?: string;
}
export interface ICategory {
  _id: string;
  name: string;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface IProduct {
  _id: string;
  title: string;
  media: string[];
  category: ICategory[];
}
export interface Brand {
  _id: string;
  business_name: string;
  profile_image: string;
}
export default function BrandList() {
  const translate = useTranslations();
  const [loading, setLoading] = useState<boolean>(true);
  const [internalLoader, setInternalLoader] = useState<boolean>(false);
  const [search, setSearch] = useState<string>("");
  const router = useRouter();
  const [vendorId, setVendorId] = useState<string>("");
  const [brands, setBrands] = useState<Brand[]>([]);
  const [searchProductList, setSearchProductList] = useState<IProduct[]>([]);
  const [productList, setProductList] = useState<IBrandProduct[]>([]);
  const [suggestedProductList, setSuggestedProductList] = useState<
    IBrandProduct[]
  >([]);
  const [currentPage, setCurrentPage] = useState(1);
  const t = useTranslations();
  // const [viewMode, setViewMode] = useState<"table" | "card">("card");
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [hasSuggestedMore, setHasSuggestedMore] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [selectedCategories, setSelectedCategories] = useState<string | null>(
    null
  );
  const loadingRef = useRef<HTMLDivElement | null>(null);

  const itemsPerPage = 20;
  useEffect(() => {
    if (!hasMore && !hasSuggestedMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !isLoading && !internalLoader) {
          setCurrentPage((p) => p + 1);
        }
      },
      {
        root: null,
        rootMargin: "200px",
        threshold: 0,
      }
    );

    const el = loadingRef.current;
    if (el) observer.observe(el);

    return () => {
      if (el) observer.unobserve(el);
    };
  }, [hasMore, hasSuggestedMore, isLoading, internalLoader]);
  // Get Brand list
  const getBrandList = async (
    page: number,
    isInternalLoader: boolean = false,
    searchValue: string = ""
  ) => {
    isInternalLoader ? setInternalLoader(true) : setLoading(true);
    try {
      const response: any = await axios.get(
        `/product/creator-product/product/search?page=${page}&limit=${itemsPerPage}${
          searchValue ? `&search=${searchValue}` : ""
        }`
      );
      if (response.status === 200) {
        const brandData = response.data.data?.vendorList;
        const productData = response.data.data?.productList;
        if (brandData?.length > 0) {
          setBrands(brandData);
        } else {
          setBrands([]);
        }
        if (productData?.length > 0) {
          setSearchProductList(productData);
        } else {
          setSearchProductList([]);
        }
        setLoading(false);
        setInternalLoader(false);
      } else {
        setLoading(false);
        setInternalLoader(false);
      }
    } catch (error) {
      const errorMessage = getErrorMessage(error);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
      setInternalLoader(false);
    }
  };
  const getBrandProductList = async (
    page: number,
    isInternalLoader: boolean = false,
    searchValue: string = "",
    vendorId: string = "",
    category: string | null = selectedCategories
  ) => {
    isInternalLoader ? setInternalLoader(true) : setLoading(true);
    try {
      const response: any = await axios.get(
        `/product/creator-product/product/list-search?page=${page}&limit=${itemsPerPage}${
          searchValue && !vendorId ? `&search=${searchValue}` : ""
        }${vendorId ? `&vendorId=${vendorId}` : ""}${
          category ? `&category=${category}` : ""
        }`
      );
      if (response.status === 200) {
        if (response?.data?.data?.productList?.list?.length > 0) {
          const productData = response?.data?.data?.productList?.list;
          const productCount = response?.data?.data?.productList?.total;
          const data = productData?.map((ele: IBrandProduct) => {
            ele.categories = ele.category?.map(
              (ele: { name: string }) => ele?.name
            );
            ele.tag = ele.tags?.join(",");
            return { ...ele };
          });
          let more =
            (page === 1 ? [...data] : [...productList, ...data])?.length <
            productCount;
          setHasMore(more);
          setProductList(page === 1 ? [...data] : [...productList, ...data]);
        } else {
          setProductList([]);
          setCurrentPage(1);
          setHasMore(false);
        }
        if (
          response?.data?.data?.suggestedList?.suggestedProductList?.length > 0
        ) {
          const productData =
            response?.data?.data?.suggestedList?.suggestedProductList;
          const productCount = response?.data?.data?.suggestedList?.total;
          const data = productData?.map((ele: IBrandProduct) => {
            ele.categories = ele.category?.map(
              (ele: { name: string }) => ele?.name
            );
            ele.tag = ele.tags?.join(",");
            return { ...ele };
          });
          let more = [...suggestedProductList, ...data]?.length < productCount;
          setHasSuggestedMore(more);
          more
            ? setSuggestedProductList([...suggestedProductList, ...data])
            : setSuggestedProductList(data);
        } else {
          setSuggestedProductList([]);
        }
        setLoading(false);
        setInternalLoader(false);
      } else {
        setLoading(false);
        setInternalLoader(false);
      }
    } catch (error) {
      const errorMessage = getErrorMessage(error);
      toast.error(errorMessage);
      setLoading(false);
      setInternalLoader(false);
    }
  };

  useEffect(() => {
    getBrandProductList(
      currentPage,
      true,
      search,
      vendorId,
      selectedCategories
    );
  }, [currentPage]);
  const debouncedSearch = useCallback(
    debounce((value: string) => {
      value && getBrandList(1, true, value);
      getBrandProductList(1, true, value);
      setCurrentPage(1);
    }, 500),
    []
  );
  const handleUpdateProduct = (id: string, collaboration: any) => {
    const updatedProductList = productList.map((product) => {
      if (product._id === id) {
        return { ...product, collaboration: collaboration };
      }
      return product;
    });
    setProductList(updatedProductList);
    const updatedSuggestedProductList = suggestedProductList.map((product) => {
      if (product._id === id) {
        return { ...product, collaboration: collaboration };
      }
      return product;
    });
    setSuggestedProductList(updatedSuggestedProductList);
  };
  const handleSearch = (value: string) => {
    setSearch(value);
    if (!value) {
      setBrands([]);
      setSearchProductList([]);
    }
    debouncedSearch(value); // call debounce on value
  };
  const handleOnFilter = (filterState: any) => {
    getBrandList(1, true, search);
  };
  const handleOnSearch = (vendor: Brand, isVendor: boolean = false) => {
    setSearch(vendor?.business_name);
    setBrands([]);
    setSearchProductList([]);
    getBrandProductList(
      1,
      true,
      vendor?.business_name,
      vendor?._id,
      selectedCategories
    );
    setVendorId(vendor?._id);
    setCurrentPage(1);
  };

  const handleSelectCategory = (selectedOptions: any) => {
    setSelectedCategories(selectedOptions);
    getBrandProductList(currentPage, true, search, vendorId, selectedOptions);
  };

  const handleDetailView = (id: string) => {
    router.push(`/creator/product-management/${id}`);
  };
  return (
    <div className={`flex flex-col p-2 md:p-4 gap-2 md:gap-4 h-full`}>
      <CategorySliderFilter
        onChange={handleSelectCategory}
        isIncludeSearch
        onSearch={handleSearch}
        search={search}
      />
      {loading ? (
        <Loading />
      ) : (
        <>
          {/* <div className="flex justify-between items-center flex-row gap-2"> */}
          {/* <SearchInput
              value={search}
              onChange={handleSearch}
              placeholder={"Search Brand or Product..."}
              className="md:max-w-[700px]"
            /> */}
          {/* <div className="flex md:flex-row flex-col gap-2 md:w-auto justify-end md:items-center items-end">
              <CategorySingleSelect onChange={handleSelectCategory} />
            </div> */}
          {/* <div className="flex md:flex-row flex-col gap-2 justify-end items-center">
              <BrandFilter onChange={handleOnFilter} />
              <PiListChecksLight
                className={`cursor-pointer md:size-[30px] size-6 ${
                  viewMode === "table" ? "text-blue-600" : "text-gray-400"
                }`}
                onClick={() => setViewMode("table")}
              />
              <IoGridOutline
                className={`cursor-pointer md:size-[30px] size-6 ${
                  viewMode === "card" ? "text-blue-600" : "text-gray-400"
                }`}
                onClick={() => setViewMode("card")}
              />
            </div> */}
          {/* </div> */}
          {internalLoader && !hasMore && <Loader />}
          {(brands?.length > 0 || searchProductList?.length > 0) && (
            <div className="flex flex-col gap-2 max-w-sm w-full mx-auto">
              {brands?.length > 0 &&
                brands?.map((brand: Brand, index: number) => (
                  <div
                    key={index}
                    className="flex items-center cursor-pointer gap-4"
                    onClick={() => handleOnSearch(brand)}
                  >
                    <img
                      src={
                        brand?.profile_image
                          ? brand?.profile_image
                          : "/assets/product/image-square.svg"
                      }
                      alt={brand?.business_name}
                      className="w-8 h-8 rounded-full"
                    />
                    <span className="text-black">{brand?.business_name}</span>
                  </div>
                ))}
              {searchProductList?.length > 0 &&
                searchProductList?.map((product: IProduct, index: number) => (
                  <div
                    key={index}
                    className="flex items-center cursor-pointer gap-4"
                    onClick={() => handleDetailView(product._id)}
                  >
                    <img
                      src={
                        product?.media?.length > 0
                          ? product?.media[0]
                          : "/assets/product/image-square.svg"
                      }
                      alt={"Product Image"}
                      className="w-8 h-8 rounded-full"
                    />
                    <span className="text-black">{`${product?.title}`}</span>
                  </div>
                ))}
            </div>
          )}
          {productList?.length > 0 ? (
            <div className="flex flex-col gap-3 rounded-[20px]">
              {search ? (
                <div className="font-bold">{`${translate(
                  "Showing_results_for"
                )} "${search}"`}</div>
              ) : (
                <div className="font-bold">{translate(`Products`)}</div>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8 gap-2 md:gap-2 h-full pb-2 mb-2 overflow-auto">
                {productList.map((item: any, i) => (
                  <ProductCard
                    key={i}
                    item={item}
                    handleUpdateProduct={handleUpdateProduct}
                    isCreatorView={true}
                  />
                ))}
              </div>
            </div>
          ) : (
            <EmptyPlaceHolder
              title={t("No_Products_Available")}
              description={t("No_Products_Available_Description")}
            />
          )}
          {suggestedProductList?.length > 0 ? (
            <div className="flex flex-col gap-3 h-full  rounded-[20px]">
              {search && (
                <div className="font-bold">{`${translate(
                  "Suggested_Products_for"
                )} "${search}"`}</div>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8 gap-2 md:gap-4 h-full  overflow-auto">
                {suggestedProductList.map((item: any, i) => (
                  <ProductCard
                    key={i}
                    item={item}
                    handleUpdateProduct={handleUpdateProduct}
                    isCreatorView={true}
                  />
                ))}
              </div>
            </div>
          ) : null}
          {(hasMore || hasSuggestedMore) && (
            <div
              className="flex justify-center py-2 text-gray-400"
              ref={loadingRef}
            >
              <LoaderCircle
                className="animate-spin"
                color="#ff4979"
                size={40}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
