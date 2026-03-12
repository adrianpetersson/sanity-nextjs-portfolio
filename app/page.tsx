import ArchiveList from "@/components/ArchiveList";
import Footer from "@/components/Footer";
import Hero from "@/components/Hero";
import { sanityClient } from "@/sanity";
import { type Project } from "@/types/project";

export default async function Home() {
  let projects: Project[] = [];
  try {
    projects = await sanityClient.fetch(
      '*[_type == "project"]{ _id, title, description, type, year, github, link, id }'
    );
  } catch {
    // Sanity fetch failed — render with empty project list
  }

  return (
    <main>
      <Hero />
      <ArchiveList projects={projects} />
      <Footer />
    </main>
  );
}
