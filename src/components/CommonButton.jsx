import React from "react";
import PropTypes from "prop-types";
import clsx from "clsx";

// Gradient background for filled variant
const gradient = "bg-gradient-to-r from-[#236689] to-[#41D87B]";
const gradientText = "text-transparent bg-clip-text bg-gradient-to-r from-[#236689] to-[#41D87B]";
const gradientBorder = "border border-[#41D87B] border-solid";

const sizeMap = {
  lg: "px-8 py-4 text-lg",
  md: "px-6 py-2.5 text-base",
  sm: "px-4 py-1.5 text-sm",
  xs: "px-2 py-1 text-xs",
};

export default function CommonButton({
  children,
  variant = "filled",
  size = "md",
  icon = null,
  className = "",
  ...props
}) {
  const baseClass =
    "inline-flex items-center gap-2 font-medium rounded-full transition-all duration-150 select-none focus:outline-none disabled:opacity-50 disabled:pointer-events-none cursor-pointer";

  let variantClass = "";
  switch (variant) {
    case "filled":
      variantClass = `${gradient} text-white btn-animated-gradient`;
      break;
    case "outline":
      variantClass = `${gradientBorder} bg-transparent ${gradientText}`;
      break;
    case "ghost":
      variantClass = `bg-transparent border-none ${gradientText}`;
      break;
    default:
      variantClass = `${gradient} text-white`;
  }

  const hoverClass = (() => {
    switch (variant) {
      case "filled":
        return "hover:brightness-90 hover:shadow-md";
      case "outline":
        return "hover:bg-gradient-to-r hover:from-[#23668999] hover:to-[#41D87B99] hover:border-2 hover:border-[#236689]";
      case "ghost":
        return "hover:bg-gradient-to-r hover:from-[#23668922] hover:to-[#41D87B22]";
      default:
        return "hover:brightness-90 hover:shadow-md";
    }
  })();

  return (
    <button
      className={clsx(baseClass, sizeMap[size], variantClass, hoverClass, className)}
      {...props}
    >
      {icon && <span className="mr-1 flex-shrink-0">{icon}</span>}
      {children}
    </button>
  );
}

CommonButton.propTypes = {
  children: PropTypes.node.isRequired,
  variant: PropTypes.oneOf(["filled", "outline", "ghost"]),
  size: PropTypes.oneOf(["lg", "md", "sm", "xs"]),
  icon: PropTypes.node,
  className: PropTypes.string,
};
