import React, { useState, useEffect } from "react";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { fetchCategories, createCategory } from "../../services/api";
import CreatableSelect from "react-select/creatable";

interface Category {
  id: string;
  name: string;
  parentId: string | null;
  level: number;
}

interface CategoryManagerProps {
  onSelectCategory: (selectedCategoryId: string) => void;
  transactionId?: string;
  categoryId?: string;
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

  useEffect(() => {
    const fetchAndSetCategories = async () => {
      try {
        const data = await fetchCategories();

        const categoriesWithLevels = calculateCategoryLevels(data);
        setCategories(categoriesWithLevels);
        if (categoryId) {
          const selectedCategory = categoriesWithLevels.find(
            (cat) => cat.id === categoryId
          );
          if (selectedCategory) {
            setParentCategory(selectedCategory.parentId);
            setSubCategory(categoryId);
          }
        }
      } catch (error) {
        console.error("Error fetching categories:", error);
      }
    };

    fetchAndSetCategories();
  }, [categoryId]);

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
    } finally {
      setLoading(false);
    }
  };

  const handleParentCategorySelection = (selected: any) => {
    const selectedId = selected?.value || null;
    // if (!selectedId) {
    //   toast.error("Category is required");
    // }
    setParentCategory(selectedId);
    setSubCategory(null);
  };

  const handleCategorySelection = (selected: any) => {
    const selectedId = selected?.value || null;
    setSubCategory(selectedId);
    if (!selectedId) {
      toast.error("Subcategory is required.");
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
    <div className="row">
      <div className="col-md-6 col-sm-12">
        <CreatableSelect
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

      <div className="col-md-6 col-sm-12">
        <CreatableSelect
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
