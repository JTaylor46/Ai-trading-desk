import { auth } from "@/lib/auth/server";
export default auth.middleware({
 loginUrl:"/auth/sign-in",
 publicRoutes:["/auth/sign-in","/api/health","/api/webhooks/tradingview","/api/signals"]
});
export const config={matcher:["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"]};
