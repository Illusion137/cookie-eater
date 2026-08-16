import { spawn, type StdioOptions } from "node:child_process";

export function filter_by_set<T>(arr: T[], get: (item: T) => string|number): T[]{
    const seen = new Set();
    return arr.filter(item => {
        const key = get(item);
        if(seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

export function groupby_map<T, V>(items: T[], keyGetter: (t: T) => any, transform: (group: T[]) => V): Record<string, V> {
    const groups = items.reduce((accumulator: Record<string, unknown[]>, item) => {
        const key = keyGetter(item);
        (accumulator[key] = accumulator[key] || []).push(item);
        return accumulator;
    }, {}) as Record<string, T[]>;
    const mapped_groups: Record<string, V> = {};
    for(const [key, value] of Object.entries(groups)) {
        mapped_groups[key] = transform(value);
    }
    return mapped_groups;
};

export async function spawn_code(cmd: string, args: string[], stdio?: StdioOptions) {
    const command = spawn(cmd, args, { stdio: stdio ?? "inherit" });
    const exit_code = new Promise<number>(resolve => {
        command.addListener("exit", (code) => {
            resolve(code ?? -1);
        });
    });
    return await exit_code;
}
