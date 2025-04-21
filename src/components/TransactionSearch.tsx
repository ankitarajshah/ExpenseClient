import axios from "axios";
import React, { useState, useEffect } from "react";
import Select from "react-select";
import { SingleValue } from "react-select";

type OptionType = {
  label: string;
  value: string;
};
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
  const [selectedDateValue, setSelectedDateValue] = useState<string | null>(
    null
  );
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

  type Field = {
    label: string;
    value: string;
    type: "text" | "number";
  };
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
  const dateOptions = [
    { label: "1 Year", value: "1yr" },
    { label: "2 Years", value: "2yr" },
    { label: "3 Years", value: "3yr" },
    { label: "1 - 3 Years", value: "1-3yr" },
  ];
  const handleDateRangeChange = (index: number, selected: any) => {
    // Update the filter based on the selected date range
    setFilters((prevFilters) => {
      return prevFilters.map((filter, i) => {
        if (i !== index) return filter;
        return {
          ...filter,
          value: selected.value, // Update the filter with the selected value
        };
      });
    });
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
    setFilters((prevFilters) => {
      return prevFilters.map((filter, i) => {
        if (i !== index) return filter;

        const previousField = fields.find((f) => f.value === filter.field);
        const newField = fields.find((f) => f.value === selected.value);

        const previousType = previousField?.type;
        const newType = newField?.type;

        let updatedOperator = filter.operator;

        // If the type changed or operator is invalid for the new type, reset operator
        if (
          previousType !== newType ||
          !operators[newType!].some((op) => op.value === filter.operator)
        ) {
          updatedOperator = operators[newType!][0].value; // default operator for new type
        }

        return {
          ...filter,
          field: selected.value,
          operator: updatedOperator,
          value: "",
        };
      });
    });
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

  // const handleSearch = async () => {
  //   setError(null);

  //   if (filters.some((filter) => !filter.value)) {
  //     setError("Please fill in all filter values.");
  //     return;
  //   }

  //   const sanitizedFilters = filters.map((filter) => ({
  //     ...filter,
  //     value: filter.value.replace(/['";]/g, ""),
  //   }));

  //   // Prepare the date filter logic for the query
  //   const query = sanitizedFilters
  //     .map((filter) => {
  //       const fieldType = fields.find(
  //         (field) => field.value === filter.field
  //       )?.type;

  //       let value = fieldType === "text" ? `'${filter.value}'` : filter.value;
  //       let operator = filter.operator;

  //       if (
  //         filter.field === "category.id" ||
  //         filter.field === "category.parentId"
  //       ) {
  //         operator = "=";
  //         value = `'${filter.value}'`;
  //       }

  //       return `${filter.field} ${operator} ${value}`;
  //     })
  //     .join(" AND ");

  //   onSearchResult(query);
  // };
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

    const today = new Date();
    let dateFilter = "";

    if (selectedDateValue) {
      const fromDate = new Date();
      const toDate = new Date();

      switch (selectedDateValue) {
        case "1yr":
          fromDate.setFullYear(today.getFullYear() - 1);
          dateFilter = `date >= '${fromDate.toISOString().split("T")[0]}'`;
          break;
        case "2yr":
          fromDate.setFullYear(today.getFullYear() - 2);
          dateFilter = `date >= '${fromDate.toISOString().split("T")[0]}'`;
          break;
        case "3yr":
          fromDate.setFullYear(today.getFullYear() - 3);
          dateFilter = `date >= '${fromDate.toISOString().split("T")[0]}'`;
          break;
        case "1-3yr":
          fromDate.setFullYear(today.getFullYear() - 3);
          toDate.setFullYear(today.getFullYear() - 1);
          dateFilter = `date >= '${
            fromDate.toISOString().split("T")[0]
          }' AND date <= '${toDate.toISOString().split("T")[0]}'`;
          break;
        default:
          break;
      }
    }

    // Build query from filters
    const filterQuery = sanitizedFilters
      .map((filter) => {
        const fieldType = fields.find(
          (field) => field.value === filter.field
        )?.type;
        let value = fieldType === "text" ? `'${filter.value}'` : filter.value;
        let operator = filter.operator;

        if (
          filter.field === "category.id" ||
          filter.field === "category.parentId"
        ) {
          operator = "=";
          value = `'${filter.value}'`;
        }

        return `${filter.field} ${operator} ${value}`;
      })
      .join(" AND ");

    // Combine filterQuery and dateFilter
    const fullQuery = [filterQuery, dateFilter].filter(Boolean).join(" AND ");

    onSearchResult(fullQuery);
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
              <div className="col-md-3 col-sm mb-3">
                {!(filters.length > 1 && index > 0) && (
                  <Select
                    options={dateOptions}
                    value={dateOptions.find(
                      (option) => option.value === selectedDateValue
                    )}
                    onChange={(selected: SingleValue<OptionType>) => {
                      setSelectedDateValue(selected?.value || null);
                    }}
                  />
                )}
              </div>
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
                <div className="col-md-1 col-sm mb-3">
                  <button
                    className="btn btn-outline-primary"
                    onClick={handleAddFilter}
                  >
                    Add Filter
                  </button>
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
