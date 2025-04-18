import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useEffect,
} from "react";

const TAB_NAMES = ["pending", "completed", "later", "all"] as const;
type TabNames = (typeof TAB_NAMES)[number];

interface TabContextType {
  activeTab: TabNames;
  setActiveTab: (tab: TabNames) => void;
  page: { [key in TabNames]: number };
  setPage: (tab: TabNames, page: number) => void;
}

const TabContext = createContext<TabContextType | undefined>(undefined);

interface TabProviderProps {
  children: ReactNode;
}

export const TabProvider: React.FC<TabProviderProps> = ({ children }) => {
  const savedTab = (localStorage.getItem("activeTab") as TabNames) || "pending";

  const isValidSavedPage = (data: any): data is { [key in TabNames]: number } =>
    typeof data === "object" &&
    TAB_NAMES.every((key) => typeof data[key] === "number");

  const savedPage = (() => {
    try {
      const data = JSON.parse(localStorage.getItem("tabPages") || "{}");
      if (isValidSavedPage(data)) return data;
    } catch (error) {
      console.error("Error reading tabPages from localStorage", error);
    }
    return TAB_NAMES.reduce(
      (acc, tab) => ({ ...acc, [tab]: 1 }),
      {} as { [key in TabNames]: number }
    );
  })();

  const [activeTab, setActiveTab] = useState<TabNames>(savedTab);
  const [page, setPage] = useState<{ [key in TabNames]: number }>(savedPage);

  useEffect(() => {
    try {
      localStorage.setItem("activeTab", activeTab);
    } catch (error) {
      console.error("Error saving activeTab to localStorage", error);
    }
  }, [activeTab]);

  useEffect(() => {
    try {
      localStorage.setItem("tabPages", JSON.stringify(page));
    } catch (error) {
      console.error("Error saving tabPages to localStorage", error);
    }
  }, [page]);

  const changePage = (tab: TabNames, newPage: number) => {
    setPage((prevState) => ({
      ...prevState,
      [tab]: newPage,
    }));
  };

  return (
    <TabContext.Provider
      value={{ activeTab, setActiveTab, page, setPage: changePage }}
    >
      {children}
    </TabContext.Provider>
  );
};

export const useTab = (): TabContextType => {
  const context = useContext(TabContext);
  if (!context) {
    throw new Error("useTab must be used within a TabProvider");
  }
  return context;
};
