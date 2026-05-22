import React from "react";
import { User } from "firebase/auth";
import { BookOpen, LogOut } from "lucide-react";

interface HeaderProps {
  user: User | null;
  onLogin: () => void;
  onLogout: () => void;
  isLoggingIn: boolean;
}

export default function Header({ user, onLogin, onLogout, isLoggingIn }: HeaderProps) {
  return (
    <header className="border-b border-gray-200 bg-white flex-shrink-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 bg-indigo-600 rounded-lg flex items-center justify-center text-white shadow-sm">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="flex items-baseline space-x-2">
            <h1 className="text-lg font-bold font-display tracking-tight text-gray-900">
              Help4<span className="text-indigo-600">Study</span>
            </h1>
            <div className="hidden md:block h-3.5 w-px bg-gray-300 mx-1"></div>
            <p className="hidden md:block text-xs text-gray-500 font-medium">Lecture Active Study Workspace</p>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          {user ? (
            <div className="flex items-center space-x-3">
              <div className="hidden sm:flex items-center space-x-2 text-[11px] bg-emerald-50 border border-emerald-100 py-1 px-2.5 rounded-full text-emerald-800 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Workspace Sync Enabled</span>
              </div>
              <div className="flex items-center space-x-2 bg-slate-50 border border-slate-100 rounded-full pl-2 pr-3.5 py-1 text-slate-700">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || "User"}
                    className="w-6 h-6 rounded-full object-cover ring-1 ring-white"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-xs">
                    {user.displayName?.[0]?.toUpperCase() || "S"}
                  </div>
                )}
                <div className="text-left">
                  <p className="text-xs font-semibold text-slate-800 leading-tight">
                    {user.displayName || "Student"}
                  </p>
                </div>
              </div>
              <button
                onClick={onLogout}
                className="inline-flex items-center justify-center space-x-1.5 text-xs font-semibold text-slate-500 hover:text-rose-600 bg-slate-50 hover:bg-rose-50 py-2 px-3 rounded-lg border border-slate-100 hover:border-rose-100 transition-all duration-150"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              onClick={onLogin}
              disabled={isLoggingIn}
              className="relative inline-flex items-center space-x-2.5 bg-white hover:bg-slate-50 text-slate-700 font-semibold border border-slate-200 shadow-sm py-2 px-4 rounded-xl text-sm transition-all duration-150 cursor-pointer disabled:opacity-55 active:scale-[0.98]"
            >
              <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-4 h-4">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
              </svg>
              <span>{isLoggingIn ? "Signing in..." : "Google Workspace Sign-in"}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
