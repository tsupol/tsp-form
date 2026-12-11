import { HTMLAttributes, ReactNode } from "react";
import clsx from "clsx";
import "../styles/form.css";

interface FormErrorMessageProps {
  error?: {
    message?: string;
  };
}

export const FormErrorMessage = ({ error }: FormErrorMessageProps) => {
  if (!error?.message) return null;
  return <span className="form-error">{error.message}</span>;
};

export type FormHintProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** The field's error. While it has a message, the error takes the line and the hint is not shown. */
  error?: {
    message?: string;
  };
  /** The hint: plain text, or text with a button (a suggestion that fills the field). Nothing → no line. */
  children?: ReactNode;
};

/**
 * The one line under a field, for a field that has something to say besides its error:
 * helper text, or a suggestion such as "Did you mean Bangkok?" with a button.
 *
 * Same slot and geometry as FormErrorMessage: it draws into the gap below the field,
 * so showing or hiding it moves nothing. One line, one message: the error wins over
 * the hint, so use FormHint in place of FormErrorMessage, not next to it.
 */
export const FormHint = ({ error, children, className, ...rest }: FormHintProps) => {
  if (error?.message) {
    return <span className={clsx("form-error", className)} {...rest}>{error.message}</span>;
  }
  if (children == null || children === false || children === "") return null;
  return <span className={clsx("form-hint", className)} {...rest}>{children}</span>;
};
