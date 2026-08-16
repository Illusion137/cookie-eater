import { get_cookies } from 'cookie-eater';

(async() => {
    const YT = '.youtube.com';
    const foo = await get_cookies([YT]);
    console.log(foo?.[YT].toString());
})()