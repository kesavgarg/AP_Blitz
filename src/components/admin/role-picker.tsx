/** Tick one role or several. Used when adding someone and when accepting an applicant. */
export function RolePicker({
  roles,
  checked = [],
}: {
  roles: Array<{ key: string; name: string }>;
  checked?: string[];
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {roles.map((role) => (
        <label
          key={role.key}
          className="cursor-pointer rounded-full border border-white/15 px-4 py-2 text-sm font-medium text-paper/80 transition has-checked:border-volt has-checked:bg-volt has-checked:text-[#170a03] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-volt"
        >
          <input type="checkbox" name="roles" value={role.key} defaultChecked={checked.includes(role.key)} className="sr-only" />
          {role.name}
        </label>
      ))}
    </div>
  );
}
