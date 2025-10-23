Merge Request Template
Description
Please include a summary of the change and which issue is fixed. Include relevant motivation and context. List any dependencies that are required for this change.
Type of Change

 
Bug fix (non-breaking change which fixes an issue)

 
New feature (non-breaking change which adds functionality)

 
Breaking change (fix or feature that would cause existing functionality to not work as expected)

 
Documentation update

 
Other (please describe):


How Has This Been Tested?
Please describe the tests that you ran to verify your changes. Provide instructions so we can reproduce. List any relevant details for your test configuration.
Security Impact Evaluation
Please evaluate the security implications of this change. Consider the following:

Does this change introduce new data inputs or modify existing ones? If so, how are they validated and sanitized?
Does this change affect authentication, authorization, or access controls?
Are there potential vulnerabilities (e.g., XSS, SQL injection, CSRF) introduced by this change?
Does this change involve sensitive data (e.g., PII, credentials)? If so, how is it protected?
Have you considered secure coding practices (e.g., OWASP guidelines) in this change?

Security Checklist:

 
Input validation and sanitization implemented

 
No sensitive data exposed in logs or error messages

 
Proper access controls enforced

 
Dependencies checked for known vulnerabilities

 
Security-relevant code reviewed by a second developer


Additional Security Notes: Provide any additional details about the security evaluation or mitigation steps taken.
Checklist

 
My code follows the style guidelines of this project

 
I have performed a self-review of my own code

 
I have commented my code, particularly in hard-to-understand areas

 
I have made corresponding changes to the documentation

 
My changes generate no new warnings

 
I have added tests that prove my fix is effective or that my feature works

 
New and existing unit tests pass locally with my changes

 
Any dependent changes have been merged and published in downstream modules


Additional Notes
Add any other context or screenshots about the merge request here.