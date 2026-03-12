import { sanityClient } from "@/sanity";
import ArchiveList from "@/components/ArchiveList";
import Footer from "@/components/Footer";
import Hero from "@/components/Hero";
import { type Project } from "@/types/project";

export default async function Home() {
  const projects: Project[] = await sanityClient.fetch(
    '*[_type == "project"]{ _id, title, description, type, year, github, link, id }',
  );

  return (
    <main>
      <Hero />
      <ArchiveList projects={projects} />
      <Footer />
    </main>
  );
}
