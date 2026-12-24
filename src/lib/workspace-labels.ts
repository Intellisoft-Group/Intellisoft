export function inquiryStatusLabel(status: string): string {
  switch (status) {
    case "new":
      return "New";
    case "in_progress":
      return "In progress";
    case "closed":
      return "Closed";
    default:
      return status.replace(/_/g, " ");
  }
}

export function inquiryStatusClass(status: string): string {
  switch (status) {
    case "new":
      return "ws-badge ws-badge-new";
    case "in_progress":
      return "ws-badge ws-badge-progress";
    case "closed":
      return "ws-badge ws-badge-closed";
    default:
      return "ws-badge";
  }
}

export function inquiryTypeLabel(type: string): string {
  switch (type) {
    case "quote":
      return "Enquiry";
    case "contact":
      return "Contact";
    case "campaign":
      return "Campaign";
    default:
      return type;
  }
}
