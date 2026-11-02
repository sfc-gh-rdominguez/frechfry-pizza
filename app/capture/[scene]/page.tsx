import type { Metadata } from "next";
import { scenes } from "@/content/scenes";
import { Capture } from "./Capture";

// A bare page per scene for lib/render/record.ts to record. Not linked from anywhere.

type Props = { params: Promise<{ scene: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(scenes).map((scene) => ({ scene }));
export const metadata: Metadata = { robots: { index: false } };

export default async function CapturePage({ params }: Props) {
  return <Capture id={(await params).scene} />;
}
