const SRC = "https://checkout.razorpay.com/v1/checkout.js";

let pending: Promise<void> | null = null;

// Loads Razorpay's official checkout script once, only when someone actually clicks Pay.
export function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  if (pending) return pending;

  pending = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      pending = null;
      script.remove();
      reject(new Error("Could not load the payment window. Check your internet connection and try again."));
    };
    document.body.appendChild(script);
  });
  return pending;
}
