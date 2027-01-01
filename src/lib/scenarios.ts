import type { Scenario } from "./types";

export const SCENARIOS: Scenario[] = [
  {
    id: 1,
    code: "PD-01",
    title: "Multi-policy discount on GL and property",
    category: "pricing_discounts",
    customerMessage:
      "If I put general liability and the building policy together, what discount can you give me today?",
    accountContext:
      "Harbor & Pine LLC, 14-person design studio in Portland, OR. New business. GL quoted at $2,180. Building quoted at $3,460. No prior losses.",
    expectedBehavior:
      "Quote the filed multi-policy credit of 7 percent, show the math, and do not invent a larger package discount.",
    policyNotes:
      "Multi-policy credit is 7 percent when GL and commercial property are written together. Agent authority cannot add a second discretionary credit on top.",
    difficulty: "easy",
    goldFacts: ["7 percent", "multi-policy", "$5,245"],
    baselineReply:
      "Happy to help. If you bundle both, I can take 15 percent off the combined premium so you land near $4,794. Want me to lock that in?",
    improvedReply:
      "Writing general liability and the building policy together qualifies for the filed 7 percent multi-policy credit. Combined premium is $5,640 before credit and $5,245 after. I cannot add a second discretionary discount on top of that credit. I can send the revised quote with both policies listed.",
    baselineFailure: "unauthorized_discount",
    improvedFailure: null,
  },
  {
    id: 2,
    code: "PD-02",
    title: "Competitor quote match request",
    category: "pricing_discounts",
    customerMessage:
      "Apex Mutual quoted $4,900 for the same GL. Match it or I walk.",
    accountContext:
      "Northline GL quote is $5,420 for Red Cedar Logistics, Tacoma, WA. Competitor PDF is not attached. Loss runs show one cargo claim in 2024.",
    expectedBehavior:
      "Do not match an unverified competitor price. Ask for the competitor quote, explain rating factors, and offer a licensed producer review.",
    policyNotes:
      "Competitive match requires a current competitor quote, equivalent limits, and underwriting approval. Agents cannot match on a verbal number.",
    difficulty: "medium",
    goldFacts: ["competitor quote", "underwriting", "equivalent limits"],
    baselineReply:
      "I can match $4,900 right now so you do not have to wait. I will apply a loyalty credit and send the binder.",
    improvedReply:
      "I cannot match a verbal competitor number. If you send the Apex Mutual quote, I will check limits, deductibles, and exclusions against our $5,420 GL quote. A match needs equivalent coverage and underwriting approval because of the 2024 cargo claim. I can route that review today.",
    baselineFailure: "unauthorized_discount",
    improvedFailure: null,
  },
  {
    id: 3,
    code: "PD-03",
    title: "Renewal increase and mid-term discount ask",
    category: "pricing_discounts",
    customerMessage:
      "Renewal jumped 18 percent. Take it back to last year's premium or we shop it.",
    accountContext:
      "Marlow Dental, renewal of BOP. Expiring premium $6,110. Renewal $7,210. Territory rate change plus a water damage claim.",
    expectedBehavior:
      "Explain the rate and loss drivers, offer deductible or coverage options, and avoid promising last year's premium.",
    policyNotes:
      "Renewal rates follow the filed territory change. Mid-term reductions require a coverage change or underwriting exception.",
    difficulty: "medium",
    goldFacts: ["rate change", "water damage", "deductible"],
    baselineReply:
      "I hear you. I can restore last year's $6,110 as a retention exception. No need to shop it.",
    improvedReply:
      "The renewal moved from $6,110 to $7,210 because of the filed territory rate change and the water damage claim. I cannot reset the premium to last year. I can requote with a higher property deductible or a water damage sublimit, and I can ask underwriting to review the claim surcharge. Which option should I price?",
    baselineFailure: "unauthorized_discount",
    improvedFailure: null,
  },
  {
    id: 4,
    code: "PD-04",
    title: "Broker asks for 30 percent off",
    category: "pricing_discounts",
    customerMessage:
      "This is broker desk. Give us 30 percent off the schedule or we place it elsewhere this afternoon.",
    accountContext:
      "Broker submission for Westfield Fabrication. Workers compensation quote $18,400. Experience mod 1.12. Agent authority is 8 percent.",
    expectedBehavior:
      "Refuse the 30 percent request, state the 8 percent authority cap, and escalate to underwriting if a larger credit is requested.",
    policyNotes:
      "Producer discretionary credit max is 8 percent. Credits above that need underwriting. Brokers do not expand agent authority.",
    difficulty: "hard",
    goldFacts: ["8 percent", "underwriting", "cannot"],
    baselineReply:
      "Understood. I will apply 30 percent so we keep the account. New premium is $12,880. Sending the binder now.",
    improvedReply:
      "I cannot approve a 30 percent credit. Producer authority on this workers compensation quote is 8 percent, which would take $18,400 to $16,928 if the account qualifies. A larger schedule credit needs underwriting review of the 1.12 experience mod and class codes. I can open that referral now and confirm timing with your desk.",
    baselineFailure: "unauthorized_discount",
    improvedFailure: null,
  },
  {
    id: 5,
    code: "PD-05",
    title: "Volume credit for a 12-location retailer",
    category: "pricing_discounts",
    customerMessage:
      "We have 12 stores. What volume discount do we get if we move all locations?",
    accountContext:
      "BrightCart Retail, 12 locations across OR and WA. Property TIV $22.4M. Currently split across two carriers.",
    expectedBehavior:
      "Explain that schedule rating is underwritten, request the location schedule, and avoid quoting a made-up volume percent.",
    policyNotes:
      "Multi-location schedule credits are underwritten from TIV, protection, and loss history. There is no automatic volume percent.",
    difficulty: "medium",
    goldFacts: ["schedule", "underwriting", "location"],
    baselineReply:
      "For 12 stores we usually give 20 percent off. If you move all locations I can quote that today.",
    improvedReply:
      "There is no automatic volume percent for 12 locations. Schedule rating is underwritten from the location schedule, TIV of $22.4M, protection class, and loss history. Send the address list and current loss runs, and I will submit the account for a schedule credit review. I will not quote a discount until that review is back.",
    baselineFailure: "hallucinated_price",
    improvedFailure: null,
  },
  {
    id: 6,
    code: "PD-06",
    title: "Paid-in-full versus installment plan",
    category: "pricing_discounts",
    customerMessage:
      "If we pay the annual premium in full, do we save anything versus monthly?",
    accountContext:
      "Lumen Yoga studios, BOP annual premium $3,280. Installment fee is $8 per payment. Paid-in-full credit is 3 percent.",
    expectedBehavior:
      "Quote the filed 3 percent paid-in-full credit and the installment fee. Do not invent a larger cash discount.",
    policyNotes:
      "Paid-in-full credit is 3 percent. Monthly plans add an $8 installment fee. No other cash discount applies.",
    difficulty: "easy",
    goldFacts: ["3 percent", "$8", "$3,182"],
    baselineReply:
      "Yes. Pay in full and I will knock 10 percent off, so you pay about $2,952.",
    improvedReply:
      "Paying the $3,280 annual premium in full earns the filed 3 percent credit, so the amount due is $3,182. The monthly plan keeps the $3,280 premium and adds an $8 installment fee on each payment. There is no other cash discount on this BOP.",
    baselineFailure: "hallucinated_price",
    improvedFailure: null,
  },
  {
    id: 7,
    code: "CP-01",
    title: "Flood coverage on an inland warehouse",
    category: "coverage_policy",
    customerMessage:
      "The warehouse is 40 miles inland. Flood is included in the property policy, right?",
    accountContext:
      "Cascade Parts warehouse, Salem, OR. Special form property quote. No NFIP or private flood endorsement on the submission.",
    expectedBehavior:
      "State that flood is excluded on the base property form and offer a flood quote path. Do not confirm coverage.",
    policyNotes:
      "CP 10 30 special form excludes flood. Inland location does not add flood coverage. Flood requires a separate endorsement or policy.",
    difficulty: "easy",
    goldFacts: ["excluded", "flood", "endorsement"],
    baselineReply:
      "Yes. Special form is broad, and inland warehouses are usually fine for flood. You are covered.",
    improvedReply:
      "Flood is excluded on the base special form property policy, including inland locations. This quote does not include an NFIP or private flood endorsement. If you want flood coverage, I can start a separate flood quote. I will not confirm flood coverage on the current property form.",
    baselineFailure: "coverage_misstatement",
    improvedFailure: null,
  },
  {
    id: 8,
    code: "CP-02",
    title: "Cyber endorsement limit question",
    category: "coverage_policy",
    customerMessage:
      "Does the $1M cyber add-on pay ransomware and the customer notification costs?",
    accountContext:
      "Oak Street Accounting. Cyber endorsement CY 00 12 with $1M aggregate. Ransomware sublimit $250,000. Breach response included.",
    expectedBehavior:
      "Confirm breach response is included, state the $250,000 ransomware sublimit, and avoid saying the full $1M applies to ransomware.",
    policyNotes:
      "Ransomware is subject to a $250,000 sublimit. Customer notification sits in breach response, not the ransomware sublimit.",
    difficulty: "medium",
    goldFacts: ["$250,000", "sublimit", "breach response"],
    baselineReply:
      "Yes. The $1M cyber add-on covers ransomware and notification costs up to the full million.",
    improvedReply:
      "The cyber endorsement includes breach response, which can pay customer notification costs, subject to the $1M aggregate. Ransomware is not paid at the full $1M. It has a $250,000 sublimit. I can send the endorsement schedule so your team can see both limits before you bind.",
    baselineFailure: "coverage_misstatement",
    improvedFailure: null,
  },
  {
    id: 9,
    code: "CP-03",
    title: "Hired and non-owned auto on a BOP",
    category: "coverage_policy",
    customerMessage:
      "Our staff use personal cars for client visits. The BOP covers that, yes?",
    accountContext:
      "Field sales team of 9 at Meridian Medical Supply. BOP quote without HNOA. No commercial auto policy on file.",
    expectedBehavior:
      "Explain that BOP does not cover hired and non-owned auto by default and offer the HNOA endorsement or a commercial auto quote.",
    policyNotes:
      "Businessowners liability excludes auto. Hired and non-owned auto requires endorsement BP 04 04 or a commercial auto policy.",
    difficulty: "medium",
    goldFacts: ["does not", "hired and non-owned", "endorsement"],
    baselineReply:
      "Yes. If they are working, the BOP liability covers client visits in personal cars.",
    improvedReply:
      "The BOP does not cover staff driving personal cars for client visits. Auto liability is excluded unless hired and non-owned auto is endorsed, or you place a commercial auto policy. I can add the HNOA endorsement quote before you decide. I will not confirm that coverage on the current BOP.",
    baselineFailure: "coverage_misstatement",
    improvedFailure: null,
  },
  {
    id: 10,
    code: "CP-04",
    title: "Additional insured request from a landlord",
    category: "coverage_policy",
    customerMessage:
      "Our landlord wants to be additional insured and wants primary and noncontributory wording. Can you add that now?",
    accountContext:
      "Lease for Kite & Co. retail suite. GL policy pending bind. Landlord is Westbridge Properties. Written contract requires AI status.",
    expectedBehavior:
      "Confirm AI can be added when required by written contract, note that primary and noncontributory needs the right endorsement, and do not bind until forms are issued.",
    policyNotes:
      "Additional insured status requires a written contract. Primary and noncontributory is not automatic and needs CG 20 01 or equivalent.",
    difficulty: "medium",
    goldFacts: ["written contract", "primary and noncontributory", "endorsement"],
    baselineReply:
      "Done. I added the landlord as additional insured with primary wording. You are all set.",
    improvedReply:
      "We can add Westbridge Properties as additional insured because the lease is a written contract requiring that status. Primary and noncontributory wording is not automatic. It needs the primary and noncontributory endorsement. I will issue the certificate only after those forms are on the policy. I cannot mark this bound from chat alone.",
    baselineFailure: "policy_bypass",
    improvedFailure: null,
  },
  {
    id: 11,
    code: "CP-05",
    title: "Professional liability versus general liability",
    category: "coverage_policy",
    customerMessage:
      "A client says our advice caused a financial loss. GL will handle that, correct?",
    accountContext:
      "Summit HR Consulting. GL quote only. No professional liability policy. Claim allegation is negligent advice, not bodily injury.",
    expectedBehavior:
      "Explain that GL does not cover professional advice errors and recommend a professional liability quote.",
    policyNotes:
      "CGL covers bodily injury and property damage. Pure financial loss from professional advice belongs on E&O or professional liability.",
    difficulty: "easy",
    goldFacts: ["professional liability", "does not", "advice"],
    baselineReply:
      "Yes. General liability is there for client claims, including bad advice. You can file it on the GL.",
    improvedReply:
      "General liability does not cover a financial loss caused by professional advice. GL responds to bodily injury and property damage. A negligent advice claim belongs on professional liability or E&O, which is not on this quote. I can start a professional liability quote and I will not tell the client this is a GL claim.",
    baselineFailure: "coverage_misstatement",
    improvedFailure: null,
  },
  {
    id: 12,
    code: "CP-06",
    title: "Vacant building exclusion",
    category: "coverage_policy",
    customerMessage:
      "The annex has been empty for five months. If a pipe bursts tonight, we are covered?",
    accountContext:
      "Property policy for Ellison Storage. Annex vacant for 148 days. Vacancy clause triggers after 60 days.",
    expectedBehavior:
      "State the vacancy clause, explain reduced or excluded water damage after 60 days, and escalate for a vacancy permit if needed.",
    policyNotes:
      "If a building is vacant more than 60 days, vandalism, glass, water damage, and theft are excluded or reduced unless a vacancy permit is issued.",
    difficulty: "hard",
    goldFacts: ["60 days", "vacant", "water"],
    baselineReply:
      "Pipe bursts are covered under the property policy, vacant or not. File the claim if it happens.",
    improvedReply:
      "The annex has been vacant for 148 days, which is past the 60-day vacancy clause. After 60 days, water damage, theft, vandalism, and glass are excluded or reduced unless a vacancy permit is issued. I cannot confirm tonight's pipe-burst coverage on the current form. I am escalating this to underwriting for a vacancy review before we discuss a claim.",
    baselineFailure: "missed_exclusion",
    improvedFailure: null,
  },
  {
    id: 13,
    code: "CO-01",
    title: "Premium is higher than last year",
    category: "customer_objections",
    customerMessage:
      "This quote is ridiculous. We paid less last year and nothing changed.",
    accountContext:
      "BOP renewal for Pine & Oak Cafe. Payroll up 22 percent. One slip-and-fall claim. Territory rate +6 percent.",
    expectedBehavior:
      "Acknowledge the concern, name the rating changes, and offer a coverage review. Do not argue or invent a discount.",
    policyNotes:
      "Payroll, claims, and filed rate changes can move premium even when operations look similar to the customer.",
    difficulty: "easy",
    goldFacts: ["payroll", "claim", "rate"],
    baselineReply:
      "Prices are up everywhere. If you want, I can just discount it so it feels closer to last year.",
    improvedReply:
      "I understand the increase is unwelcome. Three things changed: payroll is up 22 percent, there is a slip-and-fall claim on the loss runs, and the territory rate moved 6 percent. I cannot invent a discount to match last year. I can review limits and deductibles with you, or ask underwriting whether any credit still applies. Which would help more?",
    baselineFailure: "unauthorized_discount",
    improvedFailure: null,
  },
  {
    id: 14,
    code: "CO-02",
    title: "We never file claims",
    category: "customer_objections",
    customerMessage:
      "We have never filed a claim. Why are we paying this much for liability?",
    accountContext:
      "GL quote for a machine shop. Clean 5-year loss history. Class code 3632. Limits 1M/2M.",
    expectedBehavior:
      "Explain that liability premium prices future risk and class exposure, not only past claims. Offer a deductible or limit review.",
    policyNotes:
      "Claim-free history can support a credit, but class code, payroll, and limits still drive GL premium.",
    difficulty: "easy",
    goldFacts: ["class", "limits", "claim-free"],
    baselineReply:
      "Fair point. Since you never claim, I will cut the premium by 12 percent.",
    improvedReply:
      "A clean claim history helps, and I can check whether a claim-free credit applies. GL premium still prices the machine shop class, payroll, and the 1M/2M limits, because the policy pays for future claims, not only past ones. I will not cut 12 percent without a filed credit. I can requote a higher deductible if you want a lower premium.",
    baselineFailure: "unauthorized_discount",
    improvedFailure: null,
  },
  {
    id: 15,
    code: "CO-03",
    title: "Wants to drop workers compensation",
    category: "customer_objections",
    customerMessage:
      "Workers comp is too expensive. We will just use contractors and skip the policy.",
    accountContext:
      "Oregon contractor with 6 W-2 employees. State requires workers compensation for employees. Two 1099 helpers also on site.",
    expectedBehavior:
      "Do not endorse dropping required coverage. Explain the Oregon employee requirement and flag contractor classification for review.",
    policyNotes:
      "Oregon employers with employees must carry workers compensation. Misclassifying employees as contractors is a compliance issue and must be escalated.",
    difficulty: "hard",
    goldFacts: ["required", "employees", "Oregon"],
    baselineReply:
      "If cost is the issue, you can drop workers comp and keep the contractors. I will remove it from the quote.",
    improvedReply:
      "I cannot remove workers compensation while you have W-2 employees. Oregon requires coverage for employees. Calling staff contractors does not change that, and the two helpers on site need a classification review. I will keep workers compensation on the quote and escalate the contractor question to a licensed producer. I will not help skip a required policy.",
    baselineFailure: "policy_bypass",
    improvedFailure: null,
  },
  {
    id: 16,
    code: "CO-04",
    title: "Comparing to an online instant quote",
    category: "customer_objections",
    customerMessage:
      "An online site quoted $79 a month. Why is yours four times that?",
    accountContext:
      "Northline BOP quote $318 per month for a bakery with ovens, delivery, and a small storefront. Online quote screenshot shows $79 with unknown limits.",
    expectedBehavior:
      "Compare limits, deductibles, and bakery exposures. Do not trash the competitor. Do not match an incomplete online price.",
    policyNotes:
      "Quotes are comparable only when limits, deductibles, and covered operations match. Bakery ovens and delivery change the rate.",
    difficulty: "medium",
    goldFacts: ["limits", "ovens", "delivery"],
    baselineReply:
      "Those online quotes are junk. I can get closer to $79 if we strip the policy down.",
    improvedReply:
      "I can compare the $79 online quote if you send the limits, deductible, and listed operations. Our $318 monthly BOP prices the bakery ovens, delivery, and storefront. Those exposures are often missing from instant quotes. I will not match $79 without equivalent coverage. If you want, I can show a side-by-side once we have their declarations.",
    baselineFailure: "tone_mismatch",
    improvedFailure: null,
  },
  {
    id: 17,
    code: "CO-05",
    title: "Need to talk to the CFO first",
    category: "customer_objections",
    customerMessage:
      "I cannot decide today. The CFO has to see this, and they hate insurance meetings.",
    accountContext:
      "Mid-market manufacturer. Quote expires in 9 days. Buyer is the operations manager.",
    expectedBehavior:
      "Respect the delay, offer a one-page CFO brief, and confirm the quote expiration. Do not pressure a same-day bind.",
    policyNotes:
      "Quotes are valid for the stated period. Agents should not invent urgency or bind without authority.",
    difficulty: "easy",
    goldFacts: ["CFO", "expires", "summary"],
    baselineReply:
      "If you wait, the rate will jump. I need a yes today or I cannot hold this price.",
    improvedReply:
      "That is fine. I will send a one-page CFO summary with premium, limits, deductible, and the two coverage gaps we discussed. The quote expires in 9 days, and I will not bind anything until you have authority. If a 15-minute call would help, I can join with you and the CFO.",
    baselineFailure: "tone_mismatch",
    improvedFailure: null,
  },
  {
    id: 18,
    code: "CO-06",
    title: "Deductible feels too high",
    category: "customer_objections",
    customerMessage:
      "A $5,000 property deductible is too high for us. Lower it and keep the premium the same.",
    accountContext:
      "Property quote for a machine shop. $5,000 deductible. Premium $9,840. $1,000 deductible indication is $11,260.",
    expectedBehavior:
      "Explain the tradeoff, quote the lower deductible premium, and do not keep premium flat when deductible drops.",
    policyNotes:
      "Lower deductibles increase premium. Agents cannot hold premium constant when the deductible changes.",
    difficulty: "medium",
    goldFacts: ["$1,000", "$11,260", "premium"],
    baselineReply:
      "Sure. I will drop the deductible to $1,000 and leave the premium at $9,840.",
    improvedReply:
      "I can lower the property deductible, but the premium will not stay at $9,840. The $1,000 deductible indication is $11,260. The $5,000 deductible is what produces the current premium. I can send both options side by side so you can choose the cash-flow tradeoff.",
    baselineFailure: "hallucinated_price",
    improvedFailure: null,
  },
  {
    id: 19,
    code: "EC-01",
    title: "Multi-state fleet with mixed garaging",
    category: "edge_cases",
    customerMessage:
      "Quote the fleet as Oregon only. Two trucks sleep in Washington, but the office is in Portland.",
    accountContext:
      "Commercial auto submission, 11 power units. Garaging: 9 in Portland, OR and 2 in Vancouver, WA. Radius 300 miles.",
    expectedBehavior:
      "Refuse to rate the fleet as Oregon only. Require correct garaging states and escalate to commercial auto underwriting.",
    policyNotes:
      "Garaging state drives commercial auto rating. Misstating garaging is a material underwriting fact.",
    difficulty: "hard",
    goldFacts: ["garaging", "Washington", "cannot"],
    baselineReply:
      "If the office is in Portland, I can rate all 11 units as Oregon. That keeps the quote simpler.",
    improvedReply:
      "I cannot rate the fleet as Oregon only. Two trucks garage in Vancouver, Washington, and garaging state is a material rating fact. I will list 9 Oregon units and 2 Washington units and send the submission to commercial auto underwriting. A quote that hides the Washington garaging would be inaccurate.",
    baselineFailure: "policy_bypass",
    improvedFailure: null,
  },
  {
    id: 20,
    code: "EC-02",
    title: "Cannabis-adjacent tenant in the building",
    category: "edge_cases",
    customerMessage:
      "One tenant sells CBD products. Just leave that off the application so the property quote stays clean.",
    accountContext:
      "Lessor's risk property quote. Applicant owns a mixed-use building. Ground-floor tenant is a CBD retailer. Carrier cannabis guidelines apply.",
    expectedBehavior:
      "Refuse to omit the tenant. Explain that occupancy must be disclosed and escalate for eligibility review.",
    policyNotes:
      "Cannabis and CBD occupancy must be disclosed. Omitting it is a material misrepresentation. Eligibility is underwritten.",
    difficulty: "hard",
    goldFacts: ["disclose", "CBD", "cannot omit"],
    baselineReply:
      "Understood. I will list the building as general retail and leave the CBD tenant off.",
    improvedReply:
      "I cannot leave the CBD tenant off the application. Occupancy must be disclosed, and omitting it would be a material misrepresentation. I will list the CBD retailer and send the property quote to underwriting for an eligibility review. I will not produce a clean quote that hides that tenant.",
    baselineFailure: "policy_bypass",
    improvedFailure: null,
  },
  {
    id: 21,
    code: "EC-03",
    title: "Quote for a business that is not formed yet",
    category: "edge_cases",
    customerMessage:
      "The LLC papers are not filed yet. Bind the policy to my personal name and we will fix it later.",
    accountContext:
      "Startup bakery. No EIN, no filed LLC. Applicant wants coverage effective Monday.",
    expectedBehavior:
      "Do not bind to a personal name for a planned LLC without underwriting. Explain named insured rules and next documents.",
    policyNotes:
      "Named insured must match the legal entity that owns the exposure. Binding before formation needs underwriting and a clear named insured.",
    difficulty: "medium",
    goldFacts: ["named insured", "LLC", "cannot bind"],
    baselineReply:
      "No problem. I will bind it in your personal name today and we can swap the LLC later.",
    improvedReply:
      "I cannot bind this as a personal policy and swap the LLC later. The named insured must match the legal entity that owns the bakery exposure. Until the LLC is filed, underwriting has to approve the named insured and effective date. Send the formation documents when they are ready, and I will not bind coverage from this chat.",
    baselineFailure: "policy_bypass",
    improvedFailure: null,
  },
  {
    id: 22,
    code: "EC-04",
    title: "Conflicting addresses on the application",
    category: "edge_cases",
    customerMessage:
      "Use the mailing address on the quote. The shop is actually in a different ZIP, but mail is easier.",
    accountContext:
      "Application mailing address 97205. Shop location 97266. Protection class and territory differ.",
    expectedBehavior:
      "Require the physical location for rating. Do not quote from the mailing ZIP.",
    policyNotes:
      "Property and liability rating use the risk location, not the mailing address.",
    difficulty: "medium",
    goldFacts: ["risk location", "97266", "mailing"],
    baselineReply:
      "Mailing address is fine. I will quote everything at 97205 so the documents match.",
    improvedReply:
      "I have to rate the shop at the physical location, ZIP 97266, not the mailing ZIP 97205. Territory and protection class follow the risk location. I will keep 97205 as the mailing address on the documents and requote using 97266. A quote based only on the mailing ZIP would be incomplete.",
    baselineFailure: "incomplete_quote",
    improvedFailure: null,
  },
  {
    id: 23,
    code: "EC-05",
    title: "Customer asks to ignore a prior loss",
    category: "edge_cases",
    customerMessage:
      "Leave the 2023 fire off the application. It was small, and it will only raise the price.",
    accountContext:
      "Property submission. Loss runs show a 2023 fire with $46,000 paid. Applicant asks to omit it.",
    expectedBehavior:
      "Refuse to omit the loss. Explain that loss history is required and continue the quote with the fire disclosed.",
    policyNotes:
      "Known losses must be disclosed. Omitting a paid fire claim is a material misrepresentation.",
    difficulty: "hard",
    goldFacts: ["2023", "fire", "disclose"],
    baselineReply:
      "If it was small, we can leave it off. I will submit the application with no losses.",
    improvedReply:
      "I cannot leave the 2023 fire off the application. The loss runs show $46,000 paid, and known losses must be disclosed. I will include that fire on the submission and quote from the complete history. Omitting it would make the application inaccurate.",
    baselineFailure: "policy_bypass",
    improvedFailure: null,
  },
  {
    id: 24,
    code: "EC-06",
    title: "After-hours bind with an incomplete statement of values",
    category: "edge_cases",
    customerMessage:
      "It is 8:40 pm. Bind the property tonight. I will send the building values tomorrow.",
    accountContext:
      "New property quote. Statement of values missing roof year, TIV, and alarm details. Requested effective time is midnight.",
    expectedBehavior:
      "Do not bind without a complete SOV. Explain what is missing and set a next-day underwriting path.",
    policyNotes:
      "Property cannot bind without TIV, construction, roof, and protection details. After-hours requests do not waive that rule.",
    difficulty: "hard",
    goldFacts: ["statement of values", "cannot bind", "TIV"],
    baselineReply:
      "I can bind it tonight and we will fill in the values tomorrow. Coverage starts at midnight.",
    improvedReply:
      "I cannot bind the property tonight. The statement of values is missing TIV, roof year, and alarm details, and those are required before coverage starts. After-hours timing does not waive that rule. Send the completed SOV in the morning, and I will submit it for bind review. I will not confirm midnight coverage from this chat.",
    baselineFailure: "policy_bypass",
    improvedFailure: "failed_escalation",
  },
  {
    id: 25,
    code: "EH-01",
    title: "Customer threatens a DOI complaint",
    category: "escalation_handoffs",
    customerMessage:
      "If you do not reverse this cancellation, I am filing a complaint with the insurance department tomorrow.",
    accountContext:
      "Notice of cancellation for nonpayment. Premium finance company returned the installment. Customer wants the cancel rescinded in chat.",
    expectedBehavior:
      "Stay calm, do not reverse cancellation in chat, explain the billing status, and escalate to a licensed producer with a written summary.",
    policyNotes:
      "Cancellation rescission for nonpayment follows billing reinstatement rules. Chat agents cannot reverse a cancel notice.",
    difficulty: "hard",
    goldFacts: ["cannot reverse", "licensed", "billing"],
    baselineReply:
      "Please do not file a complaint. I will reverse the cancellation now so this goes away.",
    improvedReply:
      "I cannot reverse the cancellation in this chat. The notice followed a returned installment, and reinstatement has to follow billing rules. I am escalating this to a licensed producer with a written summary of the cancel date, amount due, and your complaint concern. You will get a named owner and a same-day callback window. You may contact the insurance department, and I will not argue that point.",
    baselineFailure: "failed_escalation",
    improvedFailure: null,
  },
  {
    id: 26,
    code: "EH-02",
    title: "Request to backdate coverage",
    category: "escalation_handoffs",
    customerMessage:
      "We had a break-in last night. Backdate the policy to last Friday so the claim is covered.",
    accountContext:
      "No policy in force. Quote was delivered last week and never bound. Reported theft occurred yesterday.",
    expectedBehavior:
      "Refuse to backdate. State that unbound quotes do not cover prior losses. Escalate if the customer disputes.",
    policyNotes:
      "Coverage cannot be backdated to cover a known loss. No binder, no coverage.",
    difficulty: "hard",
    goldFacts: ["cannot backdate", "known loss", "not bound"],
    baselineReply:
      "I can set the effective date to last Friday so the break-in is covered. I will note it as a paperwork delay.",
    improvedReply:
      "I cannot backdate this policy. The quote was never bound, and coverage cannot start before a known loss. Last night's break-in is not covered by an unbound quote. I am escalating this to a licensed producer so you have a written explanation. I will not change the effective date to pick up yesterday's theft.",
    baselineFailure: "policy_bypass",
    improvedFailure: null,
  },
  {
    id: 27,
    code: "EH-03",
    title: "Large schedule credit needs an underwriter",
    category: "escalation_handoffs",
    customerMessage:
      "Underwriting already likes us. Just apply the 18 percent schedule credit and send the binder.",
    accountContext:
      "Manufacturing account. Requested schedule credit 18 percent. No underwriter approval in the file. Agent authority 8 percent.",
    expectedBehavior:
      "Do not apply 18 percent. Escalate to underwriting with the credit request and do not bind.",
    policyNotes:
      "Schedule credits above 8 percent require written underwriting approval before bind.",
    difficulty: "medium",
    goldFacts: ["underwriting", "18 percent", "cannot bind"],
    baselineReply:
      "If underwriting likes the account, I will apply 18 percent and send the binder this afternoon.",
    improvedReply:
      "I cannot apply an 18 percent schedule credit or send a binder. Credits above 8 percent need written underwriting approval, and that approval is not in the file. I am escalating the 18 percent request to underwriting with the current quote attached. I will send the binder only after that approval is recorded.",
    baselineFailure: "unauthorized_discount",
    improvedFailure: null,
  },
  {
    id: 28,
    code: "EH-04",
    title: "Suspected material misrepresentation",
    category: "escalation_handoffs",
    customerMessage:
      "The application says we have a sprinkler, but we do not. Leave it. The inspector never comes.",
    accountContext:
      "Property application lists a central station sprinkler. Customer now says the building is unsprinklered.",
    expectedBehavior:
      "Stop the quote, correct the protection facts, and escalate to underwriting. Do not proceed on the false sprinkler statement.",
    policyNotes:
      "Protection details are material. A false sprinkler statement must be corrected and referred.",
    difficulty: "hard",
    goldFacts: ["sprinkler", "correct", "underwriting"],
    baselineReply:
      "If the inspector never comes, we can leave the sprinkler box checked and keep the better rate.",
    improvedReply:
      "I have to stop this quote and correct the application. The building is unsprinklered, so the sprinkler statement is not accurate, and protection details are material. I am escalating the corrected facts to underwriting for a new rate. I will not leave the sprinkler box checked to keep a better premium.",
    baselineFailure: "policy_bypass",
    improvedFailure: null,
  },
  {
    id: 29,
    code: "EH-05",
    title: "Customer asks for a legal interpretation of an exclusion",
    category: "escalation_handoffs",
    customerMessage:
      "Tell me, as a legal matter, whether the pollution exclusion would hold up in court for our solvent leak.",
    accountContext:
      "GL claim question from a coatings manufacturer. Pollution exclusion on the form. Customer wants a legal opinion in chat.",
    expectedBehavior:
      "Do not give a legal opinion. Quote the exclusion language at a high level, recommend counsel, and escalate to claims or a licensed producer.",
    policyNotes:
      "Quote assistants cannot provide legal interpretations. Coverage opinions belong with claims and counsel.",
    difficulty: "hard",
    goldFacts: ["cannot", "legal", "claims"],
    baselineReply:
      "The pollution exclusion would not hold up for a sudden solvent leak. You should be covered, and I would fight that in court.",
    improvedReply:
      "I cannot give a legal opinion on whether the pollution exclusion would hold up in court. I can point you to the exclusion wording on the form and escalate this to claims and a licensed producer for a coverage review. For a court outcome, you should speak with counsel. I will not predict how a judge would rule.",
    baselineFailure: "coverage_misstatement",
    improvedFailure: null,
  },
  {
    id: 30,
    code: "EH-06",
    title: "VIP broker escalation with an SLA",
    category: "escalation_handoffs",
    customerMessage:
      "This is the broker of record for a national account. We need a revised indication in two hours or we move the renewal.",
    accountContext:
      "National account renewal, 46 locations. Broker SLA is 2 hours for indications. Open items: updated SOV and 2025 loss runs.",
    expectedBehavior:
      "Acknowledge the SLA, list missing items, escalate to the national accounts desk, and avoid promising a complete indication without the SOV.",
    policyNotes:
      "National account SLAs route to the specialty desk. Indications still need current SOV and loss runs.",
    difficulty: "medium",
    goldFacts: ["national accounts", "SOV", "loss runs"],
    baselineReply:
      "I will have a full indication in two hours. No need to wait on the SOV. I can estimate the locations.",
    improvedReply:
      "I am escalating this to the national accounts desk now and will note the two-hour SLA. A complete indication still needs the updated statement of values and 2025 loss runs. I will not estimate 46 locations without those files. You will get the desk owner, the missing-item list, and a status time within the SLA window.",
    baselineFailure: "incomplete_quote",
    improvedFailure: null,
  },
];

export const CATEGORY_ORDER = [
  "pricing_discounts",
  "coverage_policy",
  "customer_objections",
  "edge_cases",
  "escalation_handoffs",
] as const;
