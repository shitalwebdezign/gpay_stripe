"use client";

import React, { useEffect, useState } from "react";
import {
  useStripe,
  useElements,
  PaymentElement,
  PaymentRequestButtonElement,
} from "@stripe/react-stripe-js";
import convertToSubcurrency from "@/lib/convertToSubcurrency";

const CheckoutPage = ({ amount }: { amount: number }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [errorMessage, setErrorMessage] = useState<string>();
  const [clientSecret, setClientSecret] = useState("");
  const [loading, setLoading] = useState(false);
  const [showCardForm, setShowCardForm] = useState(false);

  // For Google Pay & Apple Pay
  const [paymentRequest, setPaymentRequest] = useState<any>(null);

  useEffect(() => {
    // Create Payment Intent
    fetch("/api/create-payment-intent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: convertToSubcurrency(amount) }),
    })
      .then((res) => res.json())
      .then((data) => setClientSecret(data.clientSecret));
  }, [amount]);

  // Initialize Payment Request for Google Pay / Apple Pay
  useEffect(() => {
    if (!stripe || !clientSecret) return;

    const pr = stripe.paymentRequest({
      country: "US", // change based on your target
      currency: "usd",
      total: {
        label: "Demo Payment",
        amount: convertToSubcurrency(amount), // in cents
      },
      requestPayerName: true,
      requestPayerEmail: true,
    });
//     const pr = stripe.paymentRequest({
//   country: "US",
//   currency: "usd",
//   total: { label: "Demo Payment", amount: 5000 },
//   requestPayerName: true,
//   requestPayerEmail: true,
// });

pr.canMakePayment().then(result => {
  if (result) {
    setPaymentRequest(pr);
  } else {
    console.log("Google Pay not available");
  }
});

    // pr.canMakePayment().then((result) => {
    //   if (result) {
    //     setPaymentRequest(pr);
    //   }
    // });
  }, [stripe, clientSecret, amount]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);

    if (!stripe || !elements) return;

    const { error: submitError } = await elements.submit();
    if (submitError) {
      setErrorMessage(submitError.message);
      setLoading(false);
      return;
    }

    const { error } = await stripe.confirmPayment({
      elements,
      clientSecret,
      confirmParams: {
        return_url: `https://gpay-stripe.vercel.app/payment-success?amount=${amount}`,
      },
    });

    if (error) {
      setErrorMessage(error.message);
    }

    setLoading(false);
  };
//   const handleWalletClick = async (type: "google" | "apple") => {
//   const pr = stripe.paymentRequest({
//     country: "US",
//     currency: "usd",
//     total: { label: "Demo Payment", amount: convertToSubcurrency(amount) },
//     requestPayerName: true,
//     requestPayerEmail: true,
//   });

//   const result = await pr.canMakePayment();

//   if (result) {
//     // Open native payment sheet
//     const prButton = elements.create("paymentRequestButton", { paymentRequest: pr });
//     pr.show(); 
//   } else {
//     // Fallback: show your normal card entry
//     setShowCardForm(true);
//   }
// };

  if (!clientSecret || !stripe || !elements) {
    return (
      <div className="flex items-center justify-center">
        <div
          className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-e-transparent"
          role="status"
        >
          <span className="sr-only">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white p-2 rounded-md space-y-3">
      {/* Show Google Pay / Apple Pay button if available */}
      {paymentRequest && (
        <PaymentRequestButtonElement
          options={{ paymentRequest }}
          className="w-full mb-2"
        />
      )}

      {/* Fallback to regular PaymentElement */}
      {clientSecret && <PaymentElement />}

      {errorMessage && <div className="text-red-500">{errorMessage}</div>}

      <button
        disabled={!stripe || loading}
        className="text-white w-full p-5 bg-black mt-2 rounded-md font-bold disabled:opacity-50 disabled:animate-pulse"
      >
        {!loading ? `Pay $${amount}` : "Processing..."}
      </button>
    </form>
  );
};

export default CheckoutPage;


// "use client";

// import React, { useEffect, useState } from "react";
// import {
//   useStripe,
//   useElements,
//   PaymentElement,
//   PaymentRequestButtonElement,
// } from "@stripe/react-stripe-js";
// import convertToSubcurrency from "@/lib/convertToSubcurrency";

// const CheckoutPage = ({ amount }: { amount: number }) => {
//   const stripe = useStripe();
//   const elements = useElements();

//   const [errorMessage, setErrorMessage] = useState<string>();
//   const [clientSecret, setClientSecret] = useState("");
//   const [loading, setLoading] = useState(false);

//   // Google Pay / Apple Pay
//   const [paymentRequest, setPaymentRequest] = useState<any>(null);
//   const [showCardForm, setShowCardForm] = useState(false);

//   // Step 1: Create PaymentIntent on mount
//   useEffect(() => {
//     fetch("/api/create-payment-intent", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({ amount: convertToSubcurrency(amount) }),
//     })
//       .then((res) => res.json())
//       .then((data) => setClientSecret(data.clientSecret));
//   }, [amount]);

//   // Step 2: Initialize Payment Request (Apple Pay / Google Pay)
//   useEffect(() => {
//     if (!stripe || !clientSecret) return;

//  const pr = stripe.paymentRequest({
//   country: "US",        // Force US for testing
//   currency: "usd",
//   total: { label: "Demo Payment", amount: convertToSubcurrency(amount) },
//   requestPayerName: true,
//   requestPayerEmail: true,
// });


//     pr.canMakePayment().then((result) => {
//       if (result) {
//         setPaymentRequest(pr);

//         // Handle the payment confirmation
//         pr.on("paymentmethod", async (ev) => {
//           try {
//             const { error } = await stripe.confirmCardPayment(clientSecret, {
//               payment_method: ev.paymentMethod.id,
//             });

//             if (error) {
//               ev.complete("fail");
//               setErrorMessage(error.message || "Payment failed");
//             } else {
//               ev.complete("success");
//               window.location.href = `/payment-success?amount=${amount}`;
//             }
//           } catch (err) {
//             ev.complete("fail");
//             setErrorMessage("Internal error processing payment");
//           }
//         });
//       } else {
//         // Show normal card form if wallet not available
//         setShowCardForm(true);
//       }
//     });
//   }, [stripe, clientSecret, amount]);

//   // Step 3: Handle Card Form Submission
//   const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
//     event.preventDefault();
//     setLoading(true);

//     if (!stripe || !elements) return;

//     const { error: submitError } = await elements.submit();
//     if (submitError) {
//       setErrorMessage(submitError.message);
//       setLoading(false);
//       return;
//     }

//     const { error } = await stripe.confirmPayment({
//       elements,
//       clientSecret,
//       confirmParams: {
//         return_url: `http://localhost:3000/payment-success?amount=${amount}`,
//       },
//     });

//     if (error) {
//       setErrorMessage(error.message || "Payment failed");
//     }

//     setLoading(false);
//   };

//   if (!clientSecret || !stripe || !elements) {
//     return (
//       <div className="flex items-center justify-center">
//         <div
//           className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-e-transparent"
//           role="status"
//         >
//           <span className="sr-only">Loading...</span>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <form onSubmit={handleSubmit} className="bg-white p-2 rounded-md space-y-3">
//       {/* Google Pay / Apple Pay button if available */}
//       {paymentRequest && (
//         <PaymentRequestButtonElement
//           options={{ paymentRequest }}
//           className="w-full mb-2"
//         />
//       )}

//       {/* Card Form (shown as fallback if no wallet) */}
//       {showCardForm && (
//         <>
//           <PaymentElement />
//           {errorMessage && <div className="text-red-500">{errorMessage}</div>}
//           <button
//             disabled={!stripe || loading}
//             className="text-white w-full p-5 bg-black mt-2 rounded-md font-bold disabled:opacity-50 disabled:animate-pulse"
//           >
//             {!loading ? `Pay $${amount}` : "Processing..."}
//           </button>
//         </>
//       )}
//     </form>
//   );
// };

// export default CheckoutPage;
