# Scaling to Millions

Many systems start the same way: one rented machine running a web server and a MySQL database. This article follows the path from that machine to a system built for millions of users, using the steps in AWS's own scaling talks. It is a design walk-through, not a measurement of any real company.

The idea to keep is simple. Don't design the final system on day one. Measure, find the one thing that is running out, and give that thing its own machine, its own copies or its own queue. Then measure again.

### One box

Start with one machine holding both the web server and the database. Give it a fixed public address, point your domain at it, and close every port except web, secure web and remote login. Watch four meters: processor, memory, disk and network. When the box runs out, buy a bigger one.

{% viz scene="books/sds-scaling-aws/chapter-1" section="chapter-1" cue="0" from="0.000" to="108.240" title="One Box" %}
{% endviz %}

An Elastic IP address is static: it does not change over time and is yours until you release it. You can put it in a DNS record, and if an instance fails you can mask the failure by remapping the address to another instance in your account. Buying a bigger box is vertical scaling, adding CPUs, memory or storage to a single node. On Amazon's M5 family the sizes double at each step: m5.large has 2 vCPUs and 8 GiB, m5.xlarge 4 and 16, m5.2xlarge 8 and 32. The AWS deck calls this the simplest approach, and says it will eventually hit an endpoint. The sharper limit is the single point of failure: a component whose failure disrupts the entire system. This article gives no prices by size; check the pricing page for the sizes you would use.

### Taking the box apart

Profiling shows the database eating memory and processor while user uploads fill the disk. Files move to an object store and the database to a managed service. A private network fences everything. When the lone web server buckles at peak hours, a load balancer and several identical web servers replace it, and a content delivery network handles most static files.

{% viz scene="books/sds-scaling-aws/chapter-2" section="chapter-2" cue="0" from="0.000" to="113.428" title="The Great Unbundling" %}
{% endviz %}

Amazon S3 automatically encrypts all new object uploads. An RDS Multi-AZ DB instance deployment keeps one standby DB instance that provides failover support. In a VPC, a subnet with no direct route to an internet gateway is private, while resources in a public subnet can reach the public internet. A load balancer spreads traffic across instances in multiple Availability Zones, and with HTTPS it decrypts requests before passing them to the back-end instances. CloudFront serves files from edge locations. If a file is not at the edge, CloudFront fetches it from your origin, and by default each file stays at an edge for 24 hours. So the CDN takes most static traffic off your servers, not all of it.

### When reads dominate

In the book's example system there are a hundred reads for every write, and all of them queue at one database. Tuning the database is the first step. After that come a memory cache, sessions moved out of the web servers, and read replicas, so the master is left with writes only.

{% viz scene="books/sds-scaling-aws/chapter-3" section="chapter-3" cue="0" from="0.000" to="98.851" title="Read Heavy" %}
{% endviz %}

Jeff Dean's latency table gives a feel for the gap. Reading 1 MB in sequence takes 250,000 ns (250 µs) from memory and 30,000,000 ns (30 ms) from disk, which is 120 times longer. The same table puts a round trip inside one datacenter at 500 µs, so a cache on another machine also pays a network trip. The 250 µs is a memory read, not the time a cache takes to answer a request. The Twelve-Factor App says processes should be stateless and share-nothing, and that session state is a good candidate for a datastore with time-expiration, such as Memcached or Redis. Amazon RDS copies updates from the primary to a read replica asynchronously, and clients have read-only access to the replica. The book does not cover how far behind a replica can fall.

### Letting the fleet breathe

Traffic rises and falls over the day, and paying for the peak around the clock is wasteful. Because the web servers hold nothing, a group can add and remove them automatically between a minimum and a maximum. Slow work moves behind a queue. For the database, the long-term options are a warehouse for old rows, a bigger cache, and ways to split the data.

{% viz scene="books/sds-scaling-aws/chapter-4" section="chapter-4" cue="0" from="0.000" to="98.932" title="The Breathing City" %}
{% endviz %}

An Auto Scaling group keeps its size between the minimum and maximum capacity you specify, and spreads the desired capacity across Availability Zones. With target tracking, EC2 Auto Scaling creates and manages the CloudWatch alarms; the docs' example scales out when CPU exceeds 50 percent. A new instance can be given a warmup time, in seconds, during which it does not count toward the group's metrics. On-demand EC2 is billed from launch until the instance is stopped or terminated, per second for Linux with a 60-second minimum. Amazon SQS lets you integrate and decouple distributed systems and components, which is what lets thumbnails be made after the reply is sent. When writes strain the master, the AWS deck lists federation (splitting into multiple databases based on function), sharding (splitting one data set across multiple hosts) and moving some functions to other types of databases, such as NoSQL or graph. Amazon Redshift is the data warehouse in the picture.

### Where this comes from

This rests on the AWS re:Invent decks on scaling up to your first 10 million users (2019 and 2022), the AWS documentation for EC2, S3, RDS, VPC, Elastic Load Balancing, CloudFront, EC2 Auto Scaling, SQS and Redshift, the Twelve-Factor App chapter on processes, and Jeff Dean's talk on building large-scale distributed systems. The book leaves out prices, cache invalidation, how far a read replica can lag, what happens during a failover, and the many ways real systems differ. The 100-to-1 read ratio and the instance counts in the pictures are examples, not measurements.

**Main sources:** [slide 18](https://d1.awsstatic.com/events/reinvent/2019/REPEAT_1_Scaling_up_to_your_first_10_million_users_ARC211-R1.pdf#page=18) · [Elastic IP addresses](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/elastic-ip-addresses-eip.html) · [slide 'Moving from sync to async'](https://d1.awsstatic.com/events/Summits/reinvent2022/STP211-R1_Scaling-on-AWS-for-your-first-10-million-users-REPEAT.pdf) · [HTTP and HTTPS listener ports of a load balancer](https://docs.aws.amazon.com/elasticloadbalancing/latest/classic/elb-create-https-ssl-load-balancer.html) · [Design for profiling](https://static.googleusercontent.com/media/research.google.com/en//people/jeff/stanford-295-talk.pdf) · [slide 61](https://d1.awsstatic.com/events/reinvent/2019/REPEAT_1_Scaling_up_to_your_first_10_million_users_ARC211-R1.pdf)
