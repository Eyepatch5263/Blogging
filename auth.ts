import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models";
import { verifyPassword } from "@/lib/password";

const providers = [
  Credentials({
    id: "credentials",
    name: "Email and password",
    credentials: { email: { label: "Email", type: "email" }, password: { label: "Password", type: "password" } },
    async authorize(credentials) {
      const email = String(credentials?.email ?? "").trim().toLowerCase();
      const password = String(credentials?.password ?? "");
      if (!email || !password || password.length > 128) return null;
      await connectDB();
      const user = await User.findOne({ "personal_info.email": email }).select("+personal_info.password");
      if (!user?.personal_info?.password || !await verifyPassword(password, user.personal_info.password)) return null;
      return { id: user.id, email, name: user.personal_info.name, image: user.personal_info.profile_img, username: user.personal_info.username };
    },
  }),
  ...(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
    ? [Google({ clientId: process.env.AUTH_GOOGLE_ID, clientSecret: process.env.AUTH_GOOGLE_SECRET })]
    : []),
];

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  trustHost: true,
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 14 },
  pages: { signIn: "/signin", error: "/signin" },
  cookies: {
    sessionToken: { name: "__Secure-authjs.session-token", options: { httpOnly: true, sameSite: "none", path: "/", secure: true } },
  },
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider !== "google") return true;
      const googleProfile = profile as { email_verified?: boolean; picture?: string } | undefined;
      const email = user.email?.trim().toLowerCase();
      if (!email || googleProfile?.email_verified !== true) return false;
      await connectDB();
      let record = await User.findOne({ "personal_info.email": email });
      if (record && !record.google_auth) return false;
      if (!record) {
        const base = email.split("@")[0].replace(/[^a-z0-9_]/gi, "").slice(0, 20) || "writer";
        let username = base;
        for (let suffix = 1; await User.exists({ "personal_info.username": username }); suffix += 1) username = `${base}${suffix}`;
        record = await User.create({ personal_info: { name: user.name ?? base, email, username, profile_img: googleProfile.picture ?? user.image ?? "" }, google_auth: true });
      }
      return true;
    },
    async jwt({ token, user, account }) {
      if (user?.id && account?.provider === "credentials") { token.userId = String(user.id); token.username = user.username; }
      if (account?.provider === "google" && token.email) {
        await connectDB();
        const record = await User.findOne({ "personal_info.email": String(token.email).toLowerCase() }).select("_id personal_info.username");
        if (record) { token.userId = record.id; token.username = record.personal_info.username; }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.userId) { session.user.id = String(token.userId); session.user.username = token.username; }
      return session;
    },
  },
});
