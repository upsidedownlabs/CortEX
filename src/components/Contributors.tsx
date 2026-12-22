'use client'
import React from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../components/ui/tooltip";
import {
  Card,
  CardContent,
  CardHeader,
} from "../components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { Dialog, DialogContent, DialogTrigger, DialogTitle } from '../components/ui/dialog';
import Link from "next/link";
import { Badge } from "./ui/badge";
import { HEADER_BTN_GHOST } from "./headerButton";
import { Info } from "lucide-react";
import packageJson from '../../package.json';

interface Contributor {
  name: string;
  github: string;
  avatar: string;
  role?: string;
}

interface ContributorsProps {
  darkMode: boolean;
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

export default function Contributors({ darkMode }: ContributorsProps) {
  const primaryAccent = "text-brand-ink";
  const textPrimary = "text-ink";

  return (
    <Dialog>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <DialogTrigger asChild>
              <button type="button" className={HEADER_BTN_GHOST}>
                <Info className="h-5 w-5" strokeWidth={2} />
                <span className="sr-only">View contributors</span>
              </button>
            </DialogTrigger>
          </TooltipTrigger>
          <TooltipContent>
            <p>Contributors</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <DialogContent className="w-[44rem] max-w-[94vw] hairline border-edge bg-panel text-ink">
        <DialogTitle className="text-2xl font-semibold">
          <div className="flex items-center space-x-4 gap-2">
            <h1 className="font-display text-2xl tracking-tight">
              <span className={`font-bold ${textPrimary}`}>Cort</span>
              <span className={`${primaryAccent} font-bold`}>EX</span>
            </h1>
            <Badge className="bg-chip px-2 py-0.5 text-xs text-ink-muted">
              v{packageJson.version}
            </Badge>
          </div>
        </DialogTitle>

        <Card className="border-none shadow-none">
          <CardHeader className="mb-inner p-0">
            <div className="flex flex-col items-center w-full">
              <p className="text-2xl font-semibold">Contributors</p>
              <div className="mb-inner flex items-center gap-2 text-sm text-ink-muted">
                Listed alphabetically
              </div>
              <div className="h-[0.0625rem] w-full bg-edge" />
            </div>
          </CardHeader>

          <CardContent className="p-0">
            <div className="grid grid-cols-4 gap-inner">
              {contributors.map((contributor) => (
                <ContributorCard
                  key={contributor.github}
                  contributor={contributor}
                  darkMode={darkMode}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      </DialogContent>
    </Dialog>
  );
}

function ContributorCard({ contributor, darkMode }: { contributor: Contributor, darkMode: boolean }) {
  return (
    <Link
      href={`https://github.com/${contributor.github}`}
      target="_blank"
      rel="noopener noreferrer"
      className="group"
    >
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex flex-col items-center gap-inner rounded-lg p-inner transition-all duration-200 hover:bg-accent">
              <Avatar className="h-16 w-16 border-2 border-transparent group-hover:border-primary">
                <AvatarImage
                  src={`${contributor.avatar}?size=128`}
                  alt={contributor.name}
                  className="object-cover"
                />
                <AvatarFallback className="bg-primary text-primary-foreground">
                  {contributor.name.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>

              <div className="relative text-center">
                <p className="font-medium group-hover:text-primary transition-colors">
                  {contributor.name}
                </p>

                <p className="pointer-events-none absolute inset-x-0 top-full text-xs text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                  @{contributor.github}
                </p>
              </div>
            </div>
          </TooltipTrigger>

        </Tooltip>
      </TooltipProvider>
    </Link>
  );
}