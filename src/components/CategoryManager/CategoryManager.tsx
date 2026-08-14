import React, { useState, useEffect } from "react";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { fetchCategories, createCategory, extractErrorMessage } from "../../services/api";
import CreatableSelect from "react-select/creatable";
import type { SingleValue } from "react-select";

interface Category {
  id: string;
  name: string;
  parentId: string | null;
  level: number;
}

type CategoryOption = { value: string; label?: string };

interface CategoryManagerProps {
  onSelectCategory: (selectedCategoryId: string | null) => void;
  transactionId?: string;
  categoryId?: string | null;
}

const CategoryManager: React.FC<CategoryManagerProps> = ({
  onSelectCategory,
  transactionId,
  categoryId,
}) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [parentCategory, setParentCategory] = useState<string | null>(null);
  const [subCategory, setSubCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Fetch the full category list once on mount. The list itself doesn't
  // depend on `categoryId` (fetchCategories() always returns everything), so
  // there's no need to refetch every time the user picks a category/subcategory
  // (which changes `categoryId` via the parent's state) — doing so was causing
  // an unnecessary network request on every pick with no ordering guarantee.
  useEffect(() => {
    const fetchAndSetCategories = async () => {
      try {
        const data = await fetchCategories();

        const categoriesWithLevels = calculateCategoryLevels(data);
        setCategories(categoriesWithLevels);
      } catch (error) {
        console.error("Error fetching categories:", error);
      }
    };

    fetchAndSetCategories();
  }, []);

  // Once the categories are loaded, sync the parent/sub category selection
  // from the `categoryId` prop (e.g. hydrating the form when editing an
  // existing transaction, whose categoryId may only become available after
  // this component has already mounted). This is a pure local-state sync —
  // no network call — so it's safe to re-run whenever `categoryId` changes.
  useEffect(() => {
    if (!categoryId || categories.length === 0) {
      return;
    }

    const selectedCategory = categories.find((cat) => cat.id === categoryId);
    if (selectedCategory) {
      setParentCategory(selectedCategory.parentId);
      setSubCategory(categoryId);
    }
  }, [categoryId, categories]);

  const calculateCategoryLevels = (categories: Category[]): Category[] => {
    const map = new Map<string, Category>();
    const levels: Category[] = [];

    categories.forEach((category) =>
      map.set(category.id, { ...category, level: 0 })
    );

    categories.forEach((category) => {
      let level = 0;
      let currentCategory = category;

      while (currentCategory.parentId) {
        level++;
        currentCategory = map.get(currentCategory.parentId)!;
      }

      levels.push({ ...category, level });
    });

    return levels;
  };

  const handleCreateCategory = async (inputValue: string) => {
    setLoading(true);

    try {
      if (!inputValue) {
        toast.warn("Category name must be provided.");
        setLoading(false);
        return;
      }

      const existingCategory = categories.find(
        (cat) => cat.name.toLowerCase() === inputValue.toLowerCase()
      );

      if (existingCategory) {
        toast.error("Category name already exists.");
        setLoading(false);
        return;
      }

      const newCategory = await createCategory({
        name: inputValue,
        parentId: parentCategory,
      });

      setCategories((prevCategories) => [
        ...prevCategories,
        { ...newCategory, level: parentCategory ? 1 : 0 },
      ]);

      toast.success("Category created successfully!");
    } catch (error) {
      console.error("Error creating category:", error);
      toast.error(extractErrorMessage(error, "Failed to create category."));
    } finally {
      setLoading(false);
    }
  };

  const handleParentCategorySelection = (selected: SingleValue<CategoryOption>) => {
    const selectedId = selected?.value || null;
    // if (!selectedId) {
    //   toast.error("Category is required");
    // }
    setParentCategory(selectedId);
    setSubCategory(null);
    // Clearing the parent category also clears any previously selected
    // subcategory, so the parent form's categoryId must be cleared too.
    onSelectCategory(null);
  };

  const handleCategorySelection = (selected: SingleValue<CategoryOption>) => {
    const selectedId = selected?.value || null;
    setSubCategory(selectedId);
    if (!selectedId) {
      toast.error("Subcategory is required.");
      onSelectCategory(null);
      return;
    }
    onSelectCategory(selectedId);
  };

  const parentCategoryOptions = [
    { value: "", label: "Select or create a parent category" },
    ...categories
      .filter((cat) => cat.parentId === null)
      .map((cat) => ({
        value: cat.id,
        label: cat.name,
      })),
  ];

  const subCategoryOptions = parentCategory
    ? categories
        .filter((cat) => cat.parentId === parentCategory)
        .map((cat) => ({
          value: cat.id,
          label: cat.name,
        }))
    : [];

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <div>
        <label htmlFor="parent-category-select" className="sr-only">
          Parent category
        </label>
        <CreatableSelect
          inputId="parent-category-select"
          classNamePrefix="rs"
          aria-label="Select or create a parent category"
          isClearable
          value={
            parentCategory &&
            parentCategoryOptions.find((opt) => opt.value === parentCategory)
              ? {
                  label: categories.find((cat) => cat.id === parentCategory)
                    ?.name,
                  value: parentCategory,
                }
              : null
          }
          options={parentCategoryOptions}
          onChange={handleParentCategorySelection}
          onCreateOption={handleCreateCategory}
          isDisabled={loading}
          placeholder="Select or create a parent category"
        />
      </div>

      <div>
        <label htmlFor="sub-category-select" className="sr-only">
          Subcategory
        </label>
        <CreatableSelect
          inputId="sub-category-select"
          classNamePrefix="rs"
          aria-label="Select or create a subcategory"
          isClearable
          value={
            subCategory &&
            subCategoryOptions.find((opt) => opt.value === subCategory)
              ? {
                  label: categories.find((cat) => cat.id === subCategory)?.name,
                  value: subCategory,
                }
              : null
          }
          options={subCategoryOptions}
          onChange={handleCategorySelection}
          onCreateOption={handleCreateCategory}
          isDisabled={loading || !parentCategory}
          placeholder="Select or create a subcategory"
        />
      </div>
    </div>
  );
};

export default CategoryManager;
