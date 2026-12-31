# Performance Testing Report
## Smart Recipe Finder

### 1. Testing Tool
Autocannon was used to perform HTTP load testing on the backend API.

### 2. Root Endpoint Test

| Metric | Result |
|---|---:|
| Concurrent connections | 10 |
| Duration | 10 seconds |
| Average latency | 0.04 ms |
| Maximum latency | 24 ms |
| Average requests/second | 24,572.37 |
| Total requests | Approximately 270,000 |
| Data transferred | 86.8 MB |

### 3. Recipe Search API Test

Endpoint: GET /api/meals/search?q=chicken

| Metric | Result |
|---|---:|
| Concurrent connections | 10 |
| Duration | 10 seconds |
| Average latency | 229.91 ms |
| Median latency | 190 ms |
| 97.5th percentile latency | 679 ms |
| Maximum latency | 971 ms |
| Average requests/second | 43.3 |
| Total requests | 443 |
| Data transferred | 22.8 MB |

### 4. Automated Testing

| Metric | Result |
|---|---:|
| Test suites passed | 3 |
| Tests passed | 26 |
| Statement coverage | 67.31% |
| Branch coverage | 53.52% |
| Function coverage | 62.06% |
| Line coverage | 67.44% |

### 5. Conclusion

The backend successfully completed automated tests and load tests.

The recipe search API handled concurrent requests with an average response latency of approximately 230 ms and throughput of 43.3 requests per second.

The results provide an initial performance baseline for the Smart Recipe Finder backend. Performance may vary depending on hardware, network conditions, database state, and caching.
