export const metadata = { title: "Method: Sticker Shock" };

export default function MethodPage() {
  return (
    <>
      <div className="head">
        <p className="kicker">Method</p>
        <h1>How the numbers are made</h1>
        <p className="lede">
          I wanted to answer a plain question, what a knee MRI costs at
          hospitals near Newark and for which insurer, from the files hospitals
          are legally required to publish. Most of the work is in making those
          files agree.
        </p>
      </div>
      <section className="notes">
        <p>
          <strong>Finding the files.</strong> 45 CFR 180.50 requires each
          hospital to post a text file named cms-hpt.txt at the root of its
          website, listing each location, the page that hosts its file and a
          direct link to it. I read that file for every hospital system on my
          list instead of scraping web pages.
        </p>
        <p>
          <strong>Downloading.</strong> Files are streamed to disk with a 20 GB
          budget. A hospital whose file returns an error is recorded as not
          retrievable. I do not try to get around a refusal.
        </p>
        <p>
          <strong>Landing.</strong> CSV files (tall and wide CMS templates) and
          JSON files are read in one streaming pass. Every record is counted.
          Records carrying one of the 70 CMS shoppable-service codes are kept
          exactly as published in a bronze layer.
        </p>
        <p>
          <strong>Modelling.</strong> dbt turns bronze into one rate line per
          payer and plan. Wide CSV columns such as
          standard_charge|Aetna|PPO|negotiated_dollar are unpivoted in SQL, and
          JSON is flattened through adapter macros so the same models run on
          DuckDB and Snowflake.
        </p>
        <p>
          <strong>Rules.</strong> Each line is checked against the CMS data
          dictionary: valid code type, setting and methodology, numeric and
          positive dollar amounts, a rate for every listed payer, no conflicting
          duplicate rates. Lines that fail a blocking rule are quarantined and
          counted, never silently dropped.
        </p>
        <p>
          <strong>Comparing.</strong> A hospital&rsquo;s price for a service is
          the median of its clean negotiated dollar rates across payers and
          plans. Payer names are grouped into families with a short list of
          patterns, and names that match nothing are labelled as unmapped rather
          than guessed.
        </p>
        <p>
          <strong>Limits.</strong> These are contracted rates, not patient
          bills. Hospitals bundle services differently, so one hospital&rsquo;s
          rate for a code may cover more or less than another&rsquo;s. Distance
          is straight-line miles from Newark City Hall to the address each
          hospital publishes in its own file.
        </p>
        <p>
          <strong>History.</strong> dbt snapshots keep each hospital&rsquo;s
          file version and every rate as a slowly changing dimension, so a price
          change between file versions is kept with the dates it was valid.
        </p>
      </section>
    </>
  );
}
