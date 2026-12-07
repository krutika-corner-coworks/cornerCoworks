import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventCouponPage, type Campaign } from "./event-coupon-page";

const campaigns: Record<string, Campaign> = {
  "aws-bhopal": {
    slug: "aws-bhopal",
    prefix: "AWS",
    partner: "AWS User Group Bhopal",
    badge: "Exclusive for event attendees",
    headline: "Learn on the cloud. Work from the Corner.",
    sub: "You are at the AWS User Group Bhopal event. Register at the Corner Coworks booth and get a personal coupon.",
    date: "Event date: to be announced",
    venue: "Bhopal",
    value: "25%",
    offer: "off any plan or booking at Corner Coworks",
    valid: "Valid till 31 Mar 2027",
    aboutTitle: "About AWS User Group Bhopal",
    aboutText: "Bhopal's AWS User Group is a community of developers, architects, students and cloud professionals focused on learning, collaboration and building cloud-native products on AWS. Open to beginners and experienced professionals alike.",
    aboutPoints: [
      "Practical AWS knowledge, tools and best practices",
      "Real-world architectures and use cases",
      "Meetups, workshops and hands-on sessions",
      "Networking with local cloud practitioners and industry leaders",
    ],
    partnerLink: "https://linktr.ee/awsugbhopal",
    partnerLinkText: "Follow AWS User Group Bhopal",
    terms: "One coupon per person. Valid for one purchase of any plan or booking until 31 March 2027. Transferable once. Cannot be combined with other offers.",
  },
  "launch-week": {
    slug: "launch-week",
    prefix: "CCL",
    partner: "Corner Coworks launch week",
    badge: "Sample campaign",
    headline: "Launch week at Corner Coworks",
    sub: "Visit during launch week, register here and get a personal launch coupon.",
    date: "Sample dates",
    venue: "MP Nagar, Bhopal",
    value: "20%",
    offer: "off your first month (sample offer)",
    valid: "Sample validity",
    aboutTitle: "About launch week",
    aboutText: "Sample text. Admin writes a short description of the event here.",
    aboutPoints: ["Sample point one", "Sample point two"],
    partnerLink: "#",
    partnerLinkText: "Event details link",
    terms: "Sample terms set by admin.",
  },
};

type RouteProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    status?: string;
    autoClose?: string;
    capReached?: string;
    preview?: string;
  }>;
};

export function generateStaticParams() {
  return Object.keys(campaigns).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Pick<RouteProps, "params">): Promise<Metadata> {
  const { slug } = await params;
  const campaign = campaigns[slug];
  if (!campaign) return { title: "Event offer" };
  return {
    title: `${campaign.partner} event offer`,
    description: campaign.sub,
    robots: { index: false, follow: false },
  };
}

export default async function EventRoute({ params, searchParams }: RouteProps) {
  const [{ slug }, search] = await Promise.all([params, searchParams]);
  const campaign = campaigns[slug];
  if (!campaign) notFound();

  const isClosed =
    search.status === "closed" ||
    search.status === "off" ||
    search.autoClose === "passed" ||
    search.autoClose === "1" ||
    search.capReached === "true" ||
    search.capReached === "1";

  return <EventCouponPage campaign={campaign} isClosed={isClosed} simulateError={search.preview === "error"} />;
}
