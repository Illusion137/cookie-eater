import { Cookie, CookieJar } from "../cookies";
import { groupby_map, spawn_code } from "../utils";
import chrome_cookies_secure from '@sumi137/chrome-cookies-secure';
import uuid from 'react-native-uuid';
import path from 'path-browserify';
import fs from 'fs/promises';
import os from 'os';

const EXE = "chromelevator_x64.exe";
async function try_chromelevator(host_names: string[], profile: string): Promise<Record<string, CookieJar>|null> {
    try {
        if(process.platform !== "win32") return null;
        const output_path = path.join(os.tmpdir(), uuid.v4());
        await spawn_code(EXE, [
            "--output-path",
            output_path,
            "chrome"
        ], "ignore");
        const chrome_output_cookies_path = path.join(output_path, "Chrome", profile, "cookies.json");
        if (!(await fs.stat(chrome_output_cookies_path))) return null;

        const cookies_string = (await fs.readFile(chrome_output_cookies_path, {})).toString();
        if(typeof cookies_string === "object") return cookies_string;
        const cookies_json = JSON.parse(cookies_string) as {host: string, name: string, path: string, is_secure: boolean, is_httponly: boolean, expires: number, value:string}[];
        const all_cookies = cookies_json.map(cookie => new Cookie({
            name: cookie.name,
            value: cookie.value,
            domain: cookie.host,
            // Sum bout UNIX timestamps or something
            expires: new Date(cookie.expires / 1000 - 11644473600000),
            http_only: cookie.is_httponly,
            secure: cookie.is_secure,
            path: cookie.path
        })).filter(cookie => host_names.includes(cookie.getData().domain ?? ""));
        all_cookies.reverse(); // reverse since newer cookies get stored at the bottom

        if ((await fs.stat(output_path)).isDirectory()) await fs.rm(output_path, { recursive: true });

        return groupby_map(all_cookies, (c => c.getData().domain), (cookies) => new CookieJar(cookies));
    }
    catch(_) {
        return null;
    }
}

async function try_chrome_cookies_secure(host_names: string[], profile: string): Promise<Record<string, CookieJar>|null> {
    try {
        const cookie_map: Record<string, CookieJar> = {};
        for(const host_name of host_names) {
            cookie_map[host_name] = CookieJar.fromString(await chrome_cookies_secure.getCookiesPromised(host_name, "header", profile));
        }
        return cookie_map;
    }
    catch(e) {
        return null;
    }
}

// would add support for chrome-cookie-decrypt, but it doesn't just fail on other platforms; you simply can't intsall it naturally
export async function get_cookies(host_names: string[], profile = "Default"): Promise<Record<string, CookieJar>|null>{
    try {
        const chromelevator_result = await try_chromelevator(host_names, profile);
        if(chromelevator_result !== null) return chromelevator_result;
        const chrome_cookies_secure_result = await try_chrome_cookies_secure(host_names, profile);
        if(chrome_cookies_secure_result !== null) return chrome_cookies_secure_result;
        return null;
    }
    catch(_) {
        return null;
    }
}