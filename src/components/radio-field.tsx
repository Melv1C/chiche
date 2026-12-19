/** A choice between a few options, shown side by side. `defaultValue` is selected, or else the first one. */
export function RadioField({
  name,
  legend,
  options,
  defaultValue,
}: {
  name: string;
  legend: string;
  options: { value: string | number; label: string }[];
  defaultValue?: string | number;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm leading-none font-medium">{legend}</legend>
      <div className="flex gap-2">
        {options.map(({ value, label }, index) => (
          <label
            key={value}
            className="relative flex h-11 flex-1 cursor-pointer items-center justify-center rounded-lg border border-input px-2 text-center text-sm has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <input
              type="radio"
              name={name}
              value={value}
              defaultChecked={defaultValue === undefined ? index === 0 : value === defaultValue}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
