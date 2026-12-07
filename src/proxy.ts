import { auth } from "@/lib/auth/server";
export default auth.middleware({
 loginUrl:"/auth/sign-in",
 publicRoutes:["/auth/sign-in","/auth/forgot-password","/auth/reset-password","/api/health","/api/webhooks/tradingview","/api/internal/webhook-probe","/api/signals"]
});
export const config={matcher:["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"]};
