export const navLinks = [
  { href: "#services", label: "Services" },
  { href: "#uae-setup", label: "UAE Business Setup" },
  { href: "#contact", label: "Contact" },
];

export const sectionIds = navLinks.map(({ href }) => href.slice(1));
