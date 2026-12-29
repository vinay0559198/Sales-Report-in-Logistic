# Sales Report in Logistic

I built two dashboards to help a sales team answer two different questions. **What did we sell and how reliably did we deliver it?** And **what sales can we reasonably plan for next?**

The review connects sales to orders, geography and delivery performance. The forecast focuses on one category at a time, shows how well the model predicted past months and suggests a sales experiment. Separating the views helps readers distinguish recorded revenue, an assumed percentage change and a forecast based on sales history.

Both views run from one `dashboard.html` file and share one local n8n AI workflow. The included sample uses Brazilian e-commerce orders from Olist. You can also upload your own CSV.

[Run both dashboards](#run-both-dashboards) · [How the agent works](#how-the-agent-works) · [Rebuild the data](#rebuild-the-data)

## 1. Sales review

[Open the sales review on port 8764](http://localhost:8764/) after starting the launcher. Filter by month, state or category. The map shows where sales came from, and the table lets you compare categories, states and cities. Select **Delivery** to inspect late orders or **Data quality** to review the source checks.

![Sales review with four key metrics, monthly sales, a map of Brazil and category rankings](sales-review.png)

The sample contains **R$13,221,498.11** in merchandise sales across **96,478 delivered orders**. Freight is tracked separately. Of the 96,470 orders with a known delivery date, 93.2% arrived on time. The eight orders missing a delivery date still count towards sales.

Ask *“What if sales increase by 10%?”* With all filters cleared, the result is **R$14,543,647.92**. This scenario applies the percentage you supplied. To estimate growth from actual history, open the forecast view.

## 2. Sales forecast and AI recommendations

[Open the sales explorer on port 8765](http://localhost:8765/) and choose **Forecast**, or [open the three-month Health & Beauty forecast](http://localhost:8765/?category=Health%20%26%20beauty&forecast=3). From the review, **Forecast ↗** carries the selected category across and uses its full sales history across all states. Choose a horizon from 1 to 12 months, export the monthly figures to CSV or save the report as a PDF.

![Health and Beauty forecast with historical sales, three estimated months, average error and an AI recommendation to test an offer](sales-forecast.png)

Try these questions in order with the local agent connected.

| Ask the sales agent | Expected result on the sample |
| --- | --- |
| “Give me a sales report for Health and Beauty.” | That category alone recorded R$1,233,131.72 in sales. |
| “Forecast the next three months.” | The same category has estimated sales of R$351,720.24 for September through November 2018. |
| “What should I do next?” | The agent suggests testing an offer with a small group and comparing sales per shopper with a group that saw no offer. |

**Why test before increasing the target?** The model projects a rise of R$5,430.39 from September to November. Its average monthly error in historical testing was R$7,678.68. The estimated increase is small enough that the direction is uncertain.

The sample ends on August 29, 2018. Forecasts begin after the last month in the file. Upload recent sales to plan for upcoming months.

## Run both dashboards

1. Select **Code → Download ZIP** on GitHub. Extract the folder and open a terminal there.
2. Run `python3 run.py` with Python 3.9 or newer. On Windows, use `py run.py`.
3. The review opens automatically. Keep the terminal open while using either dashboard. Press **Ctrl+C** to stop both servers.

The localhost links point to the computer running the launcher. For offline use, open `dashboard.html` directly and click **Forecast ↗**. The charts and statistical forecasts work without AI.

To try your own data, choose **Upload CSV**, check the date, sales amount, currency and category fields, then build the report. The included `Sales.csv` uses `purchase_date`, `sales_brl` and `category`. Include a transaction identifier to distinguish legitimate identical purchases and review the duplicate setting. Uploads stay in the current view. Load the same CSV into each view when you want both analyses.

## How the agent works

One [n8n workflow](Sales%20Agent.json) handles both dashboards. The language model helps interpret the results. The calculations are performed in code.

1. **Receive and check the selection.** The browser reads the CSV locally and sends grouped totals or the selected monthly sales series to a local webhook. n8n validates the request. A simple upload summary can return immediately.
2. **Calculate the figures.** For a review question, the agent can use a calculator to test a percentage change. For a forecast, the browser and workflow independently calculate monthly estimates for the requested category.
3. **Answer the question.** The n8n AI Agent uses the Ollama Chat Model running Qwen 3.5. For the forecast it selects relevant findings and a suggested action from the calculated results.
4. **Verify and display.** The workflow checks the answer, then the dashboard compares the returned category, period, monthly amounts and total with its own calculations. A failed check leaves the local report available without AI commentary.

### Connect n8n and Ollama

1. Start Ollama and run `ollama pull qwen3.5:4b`.
2. In [local n8n](http://localhost:5678/), create a workflow and import `Sales Agent.json`.
3. Open **Ollama Chat Model** and select or create an Ollama credential. Use `http://localhost:11434` for a native setup. If n8n runs in Docker Desktop and Ollama runs on the host, use `http://host.docker.internal:11434` when accessible.
4. Save and publish the workflow. Both views use `http://localhost:5678/webhook/sales-report-local`. If you change the route, update it in the workflow, both references in the dashboard and the notebook template.
5. Reload the reports and try the questions above. When Qwen selects the findings, the forecast response identifies the model.

Keep the webhook local. The public export contains no credentials. Questions and group labels can contain sensitive information, so keep personal identifiers out of those fields and keep any saved reports containing private uploads off GitHub.

## How the forecast is evaluated

The model compares the last observed value, three- and six-month averages and a damped trend. It fits each method on earlier observations and checks predictions against later known months. The method with the lowest mean absolute error wins. The sample uses January 2017 through July 2018 for fitting and excludes the incomplete final month.

At least nine complete months are required, with positive sales in at least three. The dashboard flags insufficient history. Historical tests cover up to three steps ahead, so longer forecasts carry extra uncertainty. The average error describes past performance and is not a guaranteed prediction interval.

## Rebuild the data

The executed [EDA notebook](01_eda.ipynb) profiles five source tables, removes exact duplicates, checks identifiers and dates, joins delivered orders to item prices and reconciles amounts in integer centavos. The public export replaces original buyer and order identifiers with sequential labels.

To reproduce it in VS Code, download the full [Olist dataset from Kaggle](https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce). Name the archive `olist.zip` and place it beside the notebook and the included `brazil_states.geojson`. Select a Python kernel with pandas 2.3.3 and run all cells from the project folder. The notebook rebuilds `Sales.csv` and the combined `dashboard.html`.

The CSV has 97,276 order-category rows. For Power BI, sum `sales_brl` and count distinct `order_id` values to avoid counting mixed-category orders twice.

Run `node test.cjs` with a recent Node.js version to check sales totals, webhook paths, category selection and every forecast horizon across the 74 sample categories.

## Data and attribution

[Olist's Brazilian E-Commerce dataset](https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce) and the adapted sales data and examples are shared under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Changes include filtering to delivered orders, replacing identifiers, translating categories and aggregating sales. The map uses simplified Brazilian state boundaries from [IBGE](https://servicodados.ibge.gov.br/api/docs/malhas?versao=3).
