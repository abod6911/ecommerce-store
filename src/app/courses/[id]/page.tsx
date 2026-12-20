import React from "react";
import CourseClientView from "./CourseClientView";
import { COURSES_DATA } from "@/data/mockData";

export function generateStaticParams() {
  return COURSES_DATA.map((course) => ({
    id: course.id,
  }));
}

export default function CoursePage({ params }: { params: { id: string } }) {
  return <CourseClientView initialCourseId={params.id} />;
}
