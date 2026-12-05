import type { MyTest } from "@/lib/api/patient";
import { addDays, formatDate, formatTime } from "@/lib/format";
import type { Language } from "@/types";

/**
 * One plain sentence describing where a test stands, written for
 * patients with limited reading confidence. English and Hindi.
 */
export function testSentence(t: MyTest, lang: Language, doctorShort = "Dr. Sinha"): string {
  const hi = lang === "hi";
  const centre = t.centre?.name ?? "";
  switch (t.status) {
    case "report-uploaded":
      return hi
        ? `${formatDate(t.completedOn)} को हो गई। रिपोर्ट ${doctorShort} को भेजी गई।`
        : `Done ${formatDate(t.completedOn)}. Report sent to ${doctorShort}.`;
    case "completed":
      return hi ? `जाँच हो गई। रिपोर्ट का इंतज़ार है।` : `Done ${formatDate(t.completedOn)}. Waiting for the report.`;
    case "sample-collected":
      return hi
        ? `सैंपल दे दिया। रिपोर्ट लगभग ${t.test.turnaroundHours} घंटे में।`
        : `Sample given at ${centre}. Report usually in ${t.test.turnaroundHours} hours.`;
    case "confirmed":
      return hi
        ? `${formatDate(t.booking?.date, "medium")} ${formatTime(t.booking?.time)} को बुक है। सेंटर ने पक्का किया है।`
        : `Booked ${formatDate(t.booking?.date, "weekday").slice(0, 3)} ${formatTime(t.booking?.time)}. Centre confirmed the test is running.`;
    case "booking-requested":
      return hi
        ? `${centre} को अनुरोध भेजा। सेंटर के जवाब का इंतज़ार है।`
        : `Request sent to ${centre}. Waiting for the centre to confirm.`;
    case "not-booked":
      if (t.isOverdue)
        return hi
          ? `तारीख निकल गई। आज ही बुक करें।`
          : `Was due ${formatDate(t.dueDate)}. Please book today.`;
      return hi
        ? `अभी बुक नहीं। 15 km में ${t.nearbyCentres} जाँचे हुए सेंटर।`
        : `Not booked yet. ${t.nearbyCentres} verified ${t.nearbyCentres === 1 ? "centre" : "centres"} within 15 km.`;
    case "pending":
      return hi
        ? `${formatDate(addDays(t.dueDate, -7))} के बाद बुक करें। हम याद दिलाएँगे।`
        : `Book after ${formatDate(addDays(t.dueDate, -7))}. We will remind you.`;
  }
}

export function testName(t: { test: { name: string; nameHi: string } }, lang: Language) {
  return lang === "hi" ? t.test.nameHi : t.test.name;
}
