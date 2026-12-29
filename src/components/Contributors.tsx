'use client'
// Header info button and its popup: the app version and the contributors (each card explains itself
// with its own hover info, see CardInfo). A small dialog centred on the screen; it scales with the
// layout (a third of a 16:9 window) and its text stays at the capped text sizes like the rest of the UI.
import React from "react";
import Link from "next/link";
import { Info, X } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { HEADER_BTN_GHOST, HEADER_GHOST_GROUP_BLEED } from "./headerButton";
import packageJson from '../../package.json';

interface Contributor {
  name: string;
  github: string;
  avatar: string;
}

const contributors: Contributor[] = [
  {
    name: "Aman Maheshwari",
    github: "Amanmahe",
    avatar: "https://avatars.githubusercontent.com/Amanmahe",
  },
  {
    name: "Deepak Khatri",
    github: "lorforlinux",
    avatar: "https://avatars.githubusercontent.com/u/20015794?v=4",
  },
  {
    name: "Krishnanshu Mittal",
    github: "CIumsy",
    avatar: "https://avatars.githubusercontent.com/u/76506050?v=4",
  },
  {
    name: "Ritika Mishra",
    github: "Ritika8081",
    avatar: "https://avatars.githubusercontent.com/u/103934960?v=4",
  },
];

// Section heading, same style as the heart card's tile labels
const HEADING = "text-label font-semibold tracking-wider text-ink-muted";

export default function Contributors() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className={HEADER_BTN_GHOST} aria-label="About CortEX" title="About CortEX">
          <Info className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        </button>
      </DialogTrigger>

      <DialogContent
        aria-describedby={undefined}
        className="w-popover max-w-[calc(100dvw_-_2*var(--spacing-page))] hairline border-edge bg-panel text-ink shadow-card"
      >
        {/* Title row like a card's: close button in a zero-height box, its icon on the padding edge */}
        <div className="flex items-center justify-between gap-inner">
          <DialogTitle className="flex items-center gap-tight">
            <span className="font-display text-xl font-semibold leading-none tracking-tight">
              Cort<span className="text-brand-ink">EX</span>
            </span>
            <span className="rounded-full bg-chip px-tight py-hair text-axis font-semibold text-ink-muted">v{packageJson.version}</span>
          </DialogTitle>
          <div className={`flex h-0 items-center ${HEADER_GHOST_GROUP_BLEED}`}>
            <DialogClose className={HEADER_BTN_GHOST} aria-label="Close" title="Close">
              <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            </DialogClose>
          </div>
        </div>

        <div className="flex flex-col gap-tight">
          <span className={HEADING}>CONTRIBUTORS</span>
          <div className="grid grid-cols-2 gap-tight">
            {contributors.map((c) => (
              <Link
                key={c.github}
                href={`https://github.com/${c.github}`}
                target="_blank"
                rel="noopener noreferrer"
                title={`@${c.github}`}
                className="flex min-w-0 items-center gap-tight rounded-full p-optical pr-inner hover:bg-chip"
              >
                <Avatar className="h-control w-control">
                  <AvatarImage src={`${c.avatar}${c.avatar.includes("?") ? "&" : "?"}size=64`} alt="" className="object-cover" />
                  <AvatarFallback className="bg-chip text-axis font-semibold text-ink-muted">
                    {c.name.split(' ').map((n) => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                <span className="truncate text-label font-medium">{c.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
