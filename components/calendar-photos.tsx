import type { CSSProperties } from "react";
import Image from "next/image";
import { art } from "@/lib/campaign";

const photos = {
    hero: [
        { page: 7, x: 0.03, y: 16, width: 25 },
        { page: 19, x: 0.92, y: 32, width: 23 },
        { page: 3, x: 0.15, y: 66, width: 21 },
        { page: 15, x: 0.97, y: 83, width: 27 },
    ],
    project: [
        { page: 1, x: 0.76, y: 17, width: 32 },
        { page: 13, x: 0.07, y: 36, width: 23 },
        { page: 23, x: 0.97, y: 63, width: 29 },
        { page: 9, x: 0.29, y: 84, width: 25 },
    ],
    purchase: [
        { page: 17, x: 0.05, y: 18, width: 23 },
        { page: 5, x: 0.95, y: 37, width: 22 },
        { page: 21, x: 0.12, y: 65, width: 25 },
        { page: 11, x: 0.86, y: 86, width: 24 },
    ],
};

export default function CalendarPhotos({ section }: { section: keyof typeof photos }) {
    return (
        <div className="calendar-photos" aria-hidden="true">
            {photos[section].map(({ page, x, y, width }) => (
                <Image
                    key={page}
                    className="calendar-photo"
                    data-meow={page}
                    src={art(page)}
                    alt=""
                    width={969}
                    height={685}
                    sizes={`(max-width: 700px) 34vw, ${width}vw`}
                    style={{
                        "--photo-x": x,
                        "--photo-y": `${y}%`,
                        "--photo-width": `${width}vw`,
                    } as CSSProperties}
                />
            ))}
        </div>
    );
}
