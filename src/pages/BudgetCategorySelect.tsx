import React, { useEffect, useState } from "react";
import Select from "react-select";
import { toast } from "react-toastify";
import { fetchCategories } from "../services/api";

interface Category {
  id: string;
  name: string;
  parentId: string | null;
}

interface BudgetCategorySelectProps {
  categoryId: string | null;
  onChange: (categoryId: string | null) => void;
}

const OVERALL_OPTION = { value: null, label: "No category (overall budget)" };

// Every category flat, subcategories indented under their parent — unlike
// CategoryManager's two-dropdown picker, this lets the caller select a
// parent category directly (a budget on "Family" already rolls up all of
// its subcategories' spending server-side; forcing a subcategory pick here
// would make that feature unreachable from the UI).
const BudgetCategorySelect: React.FC<BudgetCategorySelectProps> = ({
  categoryId,
  onChange,
}) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");

  useEffect(() => {
    const load = async () => {
      try {
        const data = await fetchCategories();
        setCategories(data);
        setStatus("loaded");
      } catch (error) {
        console.error("Error fetching categories:", error);
        setStatus("error");
        toast.error("Failed to load categories — budget category may display incorrectly.");
      }
    };
    load();
  }, []);

  const options = [
    OVERALL_OPTION,
    ...categories
      .filter((cat) => cat.parentId === null)
      .flatMap((parent) => [
        { value: parent.id, label: parent.name },
        ...categories
          .filter((cat) => cat.parentId === parent.id)
          .map((child) => ({ value: child.id, label: `  – ${child.name}` })),
      ]),
  ];

  // While the category list is still loading (or failed to load), a set
  // `categoryId` that isn't in `options` yet is NOT the same thing as "this
  // budget has no category" — showing the overall option in that window
  // would misrepresent the budget's actual saved category and could lead a
  // user to "fix" a correct value into a wrong one. Only fall back to
  // OVERALL_OPTION once the list has genuinely loaded and the id truly
  // isn't in it (e.g. the category was deleted).
  const matchedOption = options.find((opt) => opt.value === categoryId);
  const selected =
    matchedOption ??
    (categoryId && status !== "loaded"
      ? { value: categoryId, label: "Loading category…" }
      : OVERALL_OPTION);

  return (
    <div>
      <label htmlFor="budget-category-select" className="sr-only">
        Category
      </label>
      <Select
        inputId="budget-category-select"
        classNamePrefix="rs"
        aria-label="Select a category for this budget"
        value={selected}
        options={options}
        onChange={(selectedOption) => onChange(selectedOption?.value ?? null)}
        placeholder="No category (overall budget)"
      />
    </div>
  );
};

export default BudgetCategorySelect;
