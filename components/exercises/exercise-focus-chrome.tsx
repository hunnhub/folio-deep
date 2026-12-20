"use client";

import { useEffect } from "react";

export function ExerciseFocusChrome() {
  useEffect(() => {
    document.body.classList.add("exercise-focus");
    return () => document.body.classList.remove("exercise-focus");
  }, []);

  return null;
}
