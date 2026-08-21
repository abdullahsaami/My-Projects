"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { db } from "@/lib/firebase";
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  writeBatch,
  doc,
  deleteDoc,
} from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import { toast } from "react-hot-toast";
import {
  Bell,
  UserPlus,
  CheckCircle2,
  XCircle,
  Info,
  ArrowRight,
  Inbox,
  Trash2,
  ShieldCheck,
} from "lucide-react";

interface NotificationItem {
  id: string;
  userId: string;
  type?: "follow" | "approval" | "rejection" | "role" | "general";
  title?: string;
  message: string;
  isRead?: boolean;
  read?: boolean;
  link?: string;
  createdAt?: any;
}

export default function NotificationsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Protect route
  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/");
    }
  }, [user, authLoading, router]);

  // Fetch & listen to notifications for current user
  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, "notifications"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(
      q,
      async (snapshot) => {
        const items: NotificationItem[] = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<NotificationItem, "id">),
        }));

        setNotifications(items);
        setLoading(false);

        // Run batch update to mark unread items as read in Firestore
        const unreadDocs = snapshot.docs.filter((docSnap) => {
          const data = docSnap.data();
          return data.isRead === false || data.read === false;
        });

        if (unreadDocs.length > 0) {
          try {
            const batch = writeBatch(db);
            unreadDocs.forEach((docSnap) => {
              const ref = doc(db, "notifications", docSnap.id);
              batch.update(ref, { isRead: true, read: true });
            });
            await batch.commit();
          } catch (err) {
            console.error("Error marking notifications as read:", err);
          }
        }
      },
      (error) => {
        console.error("Error fetching notifications:", error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  // Delete notification handler
  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteDoc(doc(db, "notifications", id));
      toast.success("Notification deleted.");
    } catch (err) {
      console.error("Error deleting notification:", err);
      toast.error("Failed to delete notification.");
    } finally {
      setDeletingId(null);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Loading notifications...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="flex-1 max-w-4xl w-full mx-auto px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800">
            <Bell className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
              Notifications
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Stay updated with project approvals, followers, and role promotions.
            </p>
          </div>
        </div>

        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
          {notifications.length} Total
        </span>
      </div>

      {/* Notifications List */}
      {notifications.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900/80 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-12 text-center text-zinc-500 dark:text-zinc-400 shadow-xs">
          <Inbox className="w-12 h-12 mx-auto mb-3 text-zinc-400 opacity-60" />
          <h2 className="text-lg font-bold text-zinc-800 dark:text-zinc-200 mb-1">
            No Notifications
          </h2>
          <p className="text-sm">
            You don't have any notifications right now.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {notifications.map((item) => {
            const isUnread = item.isRead === false || item.read === false;

            const formattedDate = item.createdAt?.toDate
              ? item.createdAt.toDate().toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "Just now";

            return (
              <div
                key={item.id}
                className={`p-5 rounded-2xl border transition-all flex items-start justify-between gap-4 ${
                  isUnread
                    ? "bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-300/80 dark:border-emerald-800/80 shadow-xs"
                    : "bg-white dark:bg-zinc-900/80 border-zinc-200/80 dark:border-zinc-800/80 shadow-xs"
                }`}
              >
                <div className="flex items-start gap-4 flex-1">
                  {/* Icon depending on notification type */}
                  <div className="p-2.5 rounded-xl bg-white dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700/80 text-emerald-600 dark:text-emerald-400 shrink-0">
                    {item.type === "follow" ? (
                      <UserPlus className="w-5 h-5 text-emerald-500" />
                    ) : item.type === "role" ? (
                      <ShieldCheck className="w-5 h-5 text-emerald-500" />
                    ) : item.type === "approval" ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    ) : item.type === "rejection" ? (
                      <XCircle className="w-5 h-5 text-red-500" />
                    ) : (
                      <Info className="w-5 h-5 text-emerald-500" />
                    )}
                  </div>

                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50">
                        {item.title || "Notification"}
                      </h3>
                      {isUnread && (
                        <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                      )}
                    </div>
                    <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                      {item.message}
                    </p>
                    <p className="text-xs text-zinc-400 pt-1">
                      {formattedDate}
                    </p>
                  </div>
                </div>

                {/* Right Actions: Link & Delete Trash Button */}
                <div className="flex items-center gap-2 shrink-0">
                  {item.link && (
                    <Link
                      href={item.link}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-zinc-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-zinc-700 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400 border border-zinc-200 dark:border-zinc-700 transition-colors"
                    >
                      <span>View</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}

                  <button
                    onClick={() => handleDelete(item.id)}
                    disabled={deletingId === item.id}
                    className="p-2 rounded-lg text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                    title="Delete notification"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
