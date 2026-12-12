import { redirect } from "next/navigation";

// the knee MRI is the question the project started from
export default function CompareIndex() {
  redirect("/compare/73721");
}
