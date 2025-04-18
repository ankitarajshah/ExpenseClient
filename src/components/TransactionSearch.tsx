import axios from "axios";
import React, { useState, useEffect } from "react";
import Select from "react-select";

const INITIAL_PAGINATION = {
  currentPage: 1,
  limit: 3,
  totalItems: 0,
  totalPages: 0,
};

type TabNames = "pending" | "completed" | "later" | "all";

type TransactionFilterProps = {
  fetchTransactions: (tab: TabNames, page: number, query: string) => void;
  pagination: Record<TabNames, typeof INITIAL_PAGINATION>;
  onSuccess: () => void;
  activeTab: TabNames;
  clearSearch: () => void;
  onSearchResult: (query: string) => void;
};

type Filter = {
  field: string;
  operator: string;
  value: string;
  logicalOperator: "AND";
};

const TransactionFilter: React.FC<TransactionFilterProps> = ({
  fetchTransactions,
  clearSearch,
  pagination,
  onSuccess,
  activeTab,
  onSearchResult,
}) => {
  const [filters, setFilters] = useState<Filter[]>([
    {
      field: "",
      operator: "",
      value: "",
      logicalOperator: "AND",
    },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<any[]>([]);

  useEffect(() => {
    const fetchCategoriesAndSubcategories = async () => {
      try {
        const categoryResponse = await axios.get(
          "http://localhost:8000/api/categories/fetch"
        );
        setCategories(categoryResponse.data);
      } catch (error) {
        console.error("Error fetching categories", error);
      }
    };

    fetchCategoriesAndSubcategories();
  }, []);

  type Field = { label: string; value: string; type: "text" | "number" };
  type Operator = { label: string; value: string };

  const fields: Field[] = [
    { label: "Transaction Title", value: "transaction.title", type: "text" },
    {
      label: "Transaction Amount",
      value: "transaction.amount",
      type: "number",
    },
    { label: "Category", value: "category.parentId", type: "text" },
    { label: "SubCategory ", value: "category.id", type: "text" },
  ];

  const operators: Record<"text" | "number", Operator[]> = {
    text: [{ label: "LIKE", value: "LIKE" }],
    number: [
      { label: "=", value: "=" },
      { label: ">=", value: ">=" },
      { label: "<=", value: "<=" },
    ],
  };

  const handleAddFilter = () => {
    setFilters([
      ...filters,
      {
        field: "",
        operator: "",
        value: "",
        logicalOperator: "AND",
      },
    ]);
  };

  const handleRemoveFilter = (index: number) => {
    setFilters(filters.filter((_, i) => i !== index));
  };

  const handleFieldChange = (index: number, selected: any) => {
    setFilters((prevFilters) =>
      prevFilters.map((filter, i) =>
        i === index ? { ...filter, field: selected.value, value: "" } : filter
      )
    );
  };

  const handleOperatorChange = (index: number, selected: any) => {
    setFilters((prevFilters) =>
      prevFilters.map((filter, i) =>
        i === index ? { ...filter, operator: selected.value } : filter
      )
    );
  };

  const handleCategoryOrSubcategoryChange = (index: number, selected: any) => {
    setFilters((prevFilters) =>
      prevFilters.map((filter, i) =>
        i === index
          ? { ...filter, field: filter.field, value: selected?.value || "" }
          : filter
      )
    );
  };

  const handleValueChange = (index: number, value: string) => {
    const updatedFilters = [...filters];
    updatedFilters[index].value = value;
    setFilters(updatedFilters);
  };

  const handleSearch = async () => {
    setError(null);

    if (filters.some((filter) => !filter.value)) {
      setError("Please fill in all filter values.");
      return;
    }

    const sanitizedFilters = filters.map((filter) => ({
      ...filter,
      value: filter.value.replace(/['";]/g, ""),
    }));

    const query = sanitizedFilters
      .map((filter) => {
        const fieldType = fields.find(
          (field) => field.value === filter.field
        )?.type;

        let value = fieldType === "text" ? `'${filter.value}'` : filter.value;
        let operator = filter.operator;

        if (filter.field === "category.id") {
          operator = "=";
          value = `'${filter.value}'`;
        }

        if (filter.field === "category.parentId") {
          operator = "=";
          value = `'${filter.value}'`;
        }

        return `${filter.field} ${operator} ${value}`;
      })
      .join(" AND ");

    onSearchResult(query);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSearch();
    }
  };
  const categoryOptions = categories.reduce((acc, category) => {
    if (category.parentId) {
      acc.push({ label: category.name, value: category.id });
    }

    return acc;
  }, []);

  const parentCategoryOptions = categories.reduce((acc, category) => {
    if (category.parentId) {
      const parentCategory = categories.find(
        (cat) => cat.id === category.parentId
      );
      if (
        parentCategory &&
        !acc.some((item: { value: any }) => item.value === parentCategory.id)
      ) {
        acc.push({
          label: parentCategory.name,
          value: parentCategory.id,
        });
      }
    }
    return acc;
  }, []);

  return (
    <div>
      <fieldset className="transaction-box position-relative mb-0 mb-md-4">
        <legend className="transaction-title">Search</legend>
        {filters.map((filter, index) => {
          const fieldType: keyof typeof operators =
            (fields.find((field) => field.value === filter.field)
              ?.type as keyof typeof operators) || "text";

          return (
            <div key={index} className="row g-2">
              <div className="row">
                <div className="col-md-3 col-sm mb-3">
                  <Select
                    options={fields}
                    value={fields.find((field) => field.value === filter.field)}
                    onChange={(selected) => handleFieldChange(index, selected)}
                    placeholder="Select Field"
                  />
                </div>
                <div className="col-md-3 col-sm mb-3">
                  <Select
                    options={operators[fieldType]}
                    value={operators[fieldType].find(
                      (op) => op.value === filter.operator
                    )}
                    onChange={(selected) =>
                      handleOperatorChange(index, selected)
                    }
                    placeholder="Select Operator"
                    className=""
                  />
                </div>
                <div className="col-md-3 col-sm mb-3">
                  {filter.field === "category.id" && (
                    <Select
                      options={categoryOptions}
                      onChange={(selected) =>
                        handleCategoryOrSubcategoryChange(index, selected)
                      }
                      placeholder="Select Category or Subcategory"
                      isClearable
                    />
                  )}

                  {filter.field === "category.parentId" && (
                    <Select
                      options={parentCategoryOptions}
                      onChange={(selected) =>
                        handleCategoryOrSubcategoryChange(index, selected)
                      }
                      placeholder="Select Parent Category"
                      isClearable
                    />
                  )}

                  {!["category.id", "category.parentId"].includes(
                    filter.field
                  ) && (
                    <input
                      type={fieldType === "number" ? "number" : "text"}
                      value={filter.value}
                      onChange={(e) => handleValueChange(index, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(e)}
                      placeholder="Value"
                      className="form-control"
                    />
                  )}
                </div>
                {filters.length > 1 && index > 0 && (
                  <div className="col-md-1 col-sm mb-3">
                    <button
                      className="btn btn-danger"
                      onClick={() => handleRemoveFilter(index)}
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {error && <p style={{ color: "red" }}>{error}</p>}
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <button className="btn btn-outline-primary" onClick={handleAddFilter}>
            Add Filter
          </button>
          <button className="btn btn-outline-primary" onClick={handleSearch}>
            Search
          </button>
          <button className="btn btn-outline-secondary" onClick={clearSearch}>
            Close
          </button>
        </div>
      </fieldset>
    </div>
  );
};

export default TransactionFilter;
