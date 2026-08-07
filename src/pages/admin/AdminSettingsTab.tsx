import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "../../components/ui/card";
import { Checkbox } from "../../components/ui/checkbox";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Button } from "../../components/ui/button";
import LoadingState from "../../components/LoadingState";
import { fetchSettings, updateSetting } from "../../services/api";

type Setting = {
  key: string;
  value: boolean | number | string;
  description: string | null;
};

const extractErrorMessage = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError(error) && error.response) {
    return error.response.data?.message || fallback;
  }
  return fallback;
};

const SETTING_META: Record<string, { title: string; description: string }> = {
  maintenanceMode: {
    title: "Maintenance mode",
    description:
      "When on, the core expense-tracking routes (transactions, categories, accounts, tags, budgets, goals) return 503. Auth and this admin panel stay reachable so you can turn it back off.",
  },
  registrationEnabled: {
    title: "Registration enabled",
    description: "When off, new users cannot register for an account.",
  },
  maxBulkInsertSize: {
    title: "Max bulk insert size",
    description: "The largest number of transactions a single bulk-insert request may contain.",
  },
};

const AdminSettingsTab: React.FC = () => {
  const [settings, setSettings] = useState<Setting[]>([]);
  const [drafts, setDrafts] = useState<Record<string, boolean | number | string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data: Setting[] = await fetchSettings();
        setSettings(data);
        setDrafts(Object.fromEntries(data.map((s) => [s.key, s.value])));
      } catch (err) {
        console.error("Error loading settings:", err);
        setError("Failed to load settings.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSave = async (key: string) => {
    if (savingKey) return;
    setSavingKey(key);
    try {
      const updated = await updateSetting(key, drafts[key]);
      setSettings((prev) => prev.map((s) => (s.key === key ? updated : s)));
      setDrafts((prev) => ({ ...prev, [key]: updated.value }));
      toast.success(`"${SETTING_META[key]?.title ?? key}" updated.`);
    } catch (err) {
      console.error("Error updating setting:", err);
      toast.error(extractErrorMessage(err, "Failed to update setting."));
    } finally {
      setSavingKey(null);
    }
  };

  if (loading) {
    return <LoadingState label="Loading settings..." rows={3} />;
  }
  if (error) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-danger/20 bg-danger-bg px-4 py-3 text-sm text-danger">
        {error}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {settings.map((setting) => {
        const meta = SETTING_META[setting.key] ?? {
          title: setting.key,
          description: setting.description ?? "",
        };
        const draft = drafts[setting.key];
        const dirty = draft !== setting.value;
        const isBoolean = typeof setting.value === "boolean";
        const isSaving = savingKey === setting.key;

        return (
          <Card key={setting.key}>
            <CardHeader>
              <CardTitle className="text-base">{meta.title}</CardTitle>
              <CardDescription>{meta.description}</CardDescription>
            </CardHeader>
            <CardContent>
              {isBoolean ? (
                <label className="flex items-center gap-2 text-sm text-foreground">
                  <Checkbox
                    checked={!!draft}
                    onChange={(e) =>
                      setDrafts((prev) => ({ ...prev, [setting.key]: e.target.checked }))
                    }
                    disabled={isSaving}
                  />
                  {draft ? "Enabled" : "Disabled"}
                </label>
              ) : (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`setting-${setting.key}`}>Value</Label>
                  <Input
                    id={`setting-${setting.key}`}
                    type="number"
                    min="1"
                    value={String(draft ?? "")}
                    onChange={(e) =>
                      setDrafts((prev) => ({ ...prev, [setting.key]: Number(e.target.value) }))
                    }
                    disabled={isSaving}
                  />
                </div>
              )}
            </CardContent>
            <CardFooter>
              <Button size="sm" onClick={() => handleSave(setting.key)} disabled={!dirty || isSaving}>
                {isSaving ? "Saving..." : "Save"}
              </Button>
            </CardFooter>
          </Card>
        );
      })}
    </div>
  );
};

export default AdminSettingsTab;
