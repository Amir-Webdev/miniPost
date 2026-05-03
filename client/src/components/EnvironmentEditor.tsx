import type { Environment } from "@/types";
import { uid } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { KeyValueEditor } from "@/components/KeyValueEditor";

type EnvironmentEditorProps = {
  environments: Environment[];
  selectedEnvironmentId: string;
  onSelectedEnvironmentIdChange: (id: string) => void;
  onEnvironmentsChange: (environments: Environment[]) => void;
};

export function EnvironmentEditor({
  environments,
  selectedEnvironmentId,
  onSelectedEnvironmentIdChange,
  onEnvironmentsChange
}: EnvironmentEditorProps) {
  const selectedEnvironment =
    environments.find((environment) => environment.id === selectedEnvironmentId) ??
    environments[0];

  function updateSelectedEnvironment(patch: Partial<Environment>) {
    if (!selectedEnvironment) return;

    onEnvironmentsChange(
      environments.map((environment) =>
        environment.id === selectedEnvironment.id
          ? { ...environment, ...patch }
          : environment
      )
    );
  }

  function addEnvironment() {
    const newEnvironment: Environment = {
      id: uid(),
      name: "New Environment",
      variables: []
    };

    onEnvironmentsChange([...environments, newEnvironment]);
    onSelectedEnvironmentIdChange(newEnvironment.id);
  }

  function deleteSelectedEnvironment() {
    if (!selectedEnvironment) return;

    const nextEnvironments = environments.filter(
      (environment) => environment.id !== selectedEnvironment.id
    );

    if (nextEnvironments.length === 0) {
      const defaultEnvironment: Environment = {
        id: uid(),
        name: "Default",
        variables: []
      };

      onEnvironmentsChange([defaultEnvironment]);
      onSelectedEnvironmentIdChange(defaultEnvironment.id);
      return;
    }

    onEnvironmentsChange(nextEnvironments);
    onSelectedEnvironmentIdChange(nextEnvironments[0].id);
  }

  if (!selectedEnvironment) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Select
          value={selectedEnvironment.id}
          onChange={(event) => onSelectedEnvironmentIdChange(event.target.value)}
          className="w-full"
        >
          {environments.map((environment) => (
            <option key={environment.id} value={environment.id}>
              {environment.name}
            </option>
          ))}
        </Select>

        <Button type="button" variant="outline" onClick={addEnvironment}>
          New
        </Button>
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-zinc-300">
          Environment name
        </label>
        <Input
          value={selectedEnvironment.name}
          onChange={(event) =>
            updateSelectedEnvironment({ name: event.target.value })
          }
        />
      </div>

      <KeyValueEditor
        rows={selectedEnvironment.variables}
        onChange={(variables) => updateSelectedEnvironment({ variables })}
        keyPlaceholder="baseUrl"
        valuePlaceholder="https://api.example.com"
      />

      <Button type="button" variant="destructive" onClick={deleteSelectedEnvironment}>
        Delete environment
      </Button>
    </div>
  );
}
